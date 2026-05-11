using ExpenseClaim.Application.DTOs;
using ExpenseClaim.Domain.Entities;
using ExpenseClaim.Domain.Enums;
using ExpenseClaim.Infrastructure.Data;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ExpenseClaim.Application.Services;

public class ClaimsService : IClaimsService
{
    private readonly ExpenseClaimDbContext _db;
    private readonly ILogger<ClaimsService> _logger;

    public ClaimsService(ExpenseClaimDbContext db, ILogger<ClaimsService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task<ClaimDto> CreateAsync(CreateClaimDto dto, Guid userId)
    {
        if (string.IsNullOrWhiteSpace(dto.Title))
            throw new ValidationException("Title is required.");
        if (dto.PeriodFrom > dto.PeriodTo)
            throw new ValidationException("PeriodFrom must be on or before PeriodTo.");
        if (dto.Lines == null || dto.Lines.Count == 0)
            throw new ValidationException("At least one line item is required.");
        if (dto.Lines.Any(l => l.Amount <= 0))
            throw new ValidationException("Each line item amount must be greater than zero.");

        var claim = new Claim
        {
            Id = Guid.NewGuid(),
            OwnerUserId = userId,
            Title = dto.Title,
            PeriodFrom = dto.PeriodFrom,
            PeriodTo = dto.PeriodTo,
            Currency = dto.Currency,
            Status = ClaimStatus.Draft,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        claim.Lines = dto.Lines.Select(l => new ClaimLine
        {
            Id = Guid.NewGuid(),
            ClaimId = claim.Id,
            LineDate = l.LineDate,
            Category = l.Category,
            Description = l.Description,
            Amount = l.Amount,
            Note = l.Note
        }).ToList();

        // Server computes total — never trust client
        claim.Total = claim.Lines.Sum(l => l.Amount);

        _db.Claims.Add(claim);
        await _db.SaveChangesAsync();

        return await GetByIdInternalAsync(claim.Id);
    }

    public async Task<ClaimDto> UpdateAsync(Guid claimId, UpdateClaimDto dto, Guid userId)
    {
        var claim = await _db.Claims
            .Include(c => c.Lines)
            .FirstOrDefaultAsync(c => c.Id == claimId)
            ?? throw new KeyNotFoundException("Claim not found.");

        if (claim.OwnerUserId != userId)
            throw new UnauthorizedAccessException("Access denied.");

        if (claim.Status != ClaimStatus.Draft)
            throw new ValidationException("Only Draft claims can be edited.");

        if (string.IsNullOrWhiteSpace(dto.Title))
            throw new ValidationException("Title is required.");
        if (dto.PeriodFrom > dto.PeriodTo)
            throw new ValidationException("PeriodFrom must be on or before PeriodTo.");
        if (dto.Lines == null || dto.Lines.Count == 0)
            throw new ValidationException("At least one line item is required.");
        if (dto.Lines.Any(l => l.Amount <= 0))
            throw new ValidationException("Each line item amount must be greater than zero.");

        claim.Title = dto.Title;
        claim.PeriodFrom = dto.PeriodFrom;
        claim.PeriodTo = dto.PeriodTo;
        claim.Currency = dto.Currency;
        claim.UpdatedAt = DateTime.UtcNow;

        // Snapshot old lines before touching the navigation property to avoid
        // EF relationship-fixup corrupting the Deleted state of the old rows.
        var oldLines = claim.Lines.ToList();
        _db.ClaimLines.RemoveRange(oldLines);

        var newLines = dto.Lines.Select(l => new ClaimLine
        {
            Id = Guid.NewGuid(),
            ClaimId = claim.Id,
            LineDate = l.LineDate,
            Category = l.Category,
            Description = l.Description,
            Amount = l.Amount,
            Note = l.Note
        }).ToList();

        _db.ClaimLines.AddRange(newLines);

        // Server recomputes total
        claim.Total = newLines.Sum(l => l.Amount);

        await _db.SaveChangesAsync();
        return await GetByIdInternalAsync(claim.Id);
    }

    public async Task<ClaimDto> GetByIdAsync(Guid claimId, Guid userId, UserRole role)
    {
        var claim = await _db.Claims
            .Include(c => c.Owner)
            .Include(c => c.Lines)
            .Include(c => c.Decisions).ThenInclude(d => d.DecidedBy)
            .FirstOrDefaultAsync(c => c.Id == claimId)
            ?? throw new KeyNotFoundException("Claim not found.");

        // 403 not 404 — don't leak existence via 404
        if (role == UserRole.Employee && claim.OwnerUserId != userId)
            throw new UnauthorizedAccessException("Access denied.");

        return ClaimDto.FromEntity(claim);
    }

    public async Task<PagedResult<ClaimDto>> ListAsync(ClaimFilterDto filter, Guid userId, UserRole role)
    {
        var query = _db.Claims
            .Include(c => c.Owner)
            .Include(c => c.Lines)
            .AsQueryable();

        if (role == UserRole.Employee)
        {
            query = query.Where(c => c.OwnerUserId == userId);
        }
        else
        {
            // Manager sees all non-draft claims
            query = query.Where(c => c.Status != ClaimStatus.Draft);
        }

        if (filter.Status.HasValue)
            query = query.Where(c => c.Status == filter.Status.Value);

        if (filter.FromDate.HasValue)
            query = query.Where(c => c.PeriodFrom >= filter.FromDate.Value);

        if (filter.ToDate.HasValue)
            query = query.Where(c => c.PeriodTo <= filter.ToDate.Value);

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(c => c.UpdatedAt)
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync();

        return new PagedResult<ClaimDto>
        {
            Items = items.Select(ClaimDto.FromEntity).ToList(),
            TotalCount = totalCount,
            Page = filter.Page,
            PageSize = filter.PageSize
        };
    }

    public async Task<ClaimDto> SubmitAsync(Guid claimId, Guid userId)
    {
        var claim = await _db.Claims
            .Include(c => c.Lines)
            .FirstOrDefaultAsync(c => c.Id == claimId)
            ?? throw new KeyNotFoundException("Claim not found.");

        if (claim.OwnerUserId != userId)
            throw new UnauthorizedAccessException("Access denied.");

        if (claim.Status != ClaimStatus.Draft)
            throw new ValidationException("Only Draft claims can be submitted.");

        // Server-authoritative total — ignore whatever client thinks
        claim.Total = claim.Lines.Sum(l => l.Amount);

        if (claim.Total > 5000m)
            throw new ValidationException("Claim total exceeds the 5,000 limit.");

        claim.Status = ClaimStatus.Submitted;
        claim.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        _logger.LogInformation("Claim {ClaimId} submitted by user {UserId}", claimId, userId);
        return await GetByIdInternalAsync(claimId);
    }

    public async Task<ClaimDto> ApproveAsync(Guid claimId, Guid managerId, string? comment)
    {
        var claim = await _db.Claims
            .FirstOrDefaultAsync(c => c.Id == claimId)
            ?? throw new KeyNotFoundException("Claim not found.");

        if (claim.Status != ClaimStatus.Submitted)
            throw new ValidationException("Only Submitted claims can be approved.");

        claim.Status = ClaimStatus.Approved;
        claim.UpdatedAt = DateTime.UtcNow;

        // Status update + decision written in the same SaveChangesAsync = atomic
        _db.ClaimDecisions.Add(new ClaimDecision
        {
            Id = Guid.NewGuid(),
            ClaimId = claimId,
            DecidedByUserId = managerId,
            Decision = "Approved",
            Comment = comment ?? string.Empty,
            DecidedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync();
        _logger.LogInformation("Claim {ClaimId} approved by manager {ManagerId}", claimId, managerId);
        return await GetByIdInternalAsync(claimId);
    }

    public async Task<ClaimDto> RejectAsync(Guid claimId, Guid managerId, string comment)
    {
        if (string.IsNullOrWhiteSpace(comment))
            throw new ValidationException("Comment is required when rejecting a claim.");

        var claim = await _db.Claims
            .FirstOrDefaultAsync(c => c.Id == claimId)
            ?? throw new KeyNotFoundException("Claim not found.");

        if (claim.Status != ClaimStatus.Submitted)
            throw new ValidationException("Only Submitted claims can be rejected.");

        claim.Status = ClaimStatus.Rejected;
        claim.UpdatedAt = DateTime.UtcNow;

        // Status update + decision written in the same SaveChangesAsync = atomic
        _db.ClaimDecisions.Add(new ClaimDecision
        {
            Id = Guid.NewGuid(),
            ClaimId = claimId,
            DecidedByUserId = managerId,
            Decision = "Rejected",
            Comment = comment,
            DecidedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync();
        _logger.LogInformation("Claim {ClaimId} rejected by manager {ManagerId}", claimId, managerId);
        return await GetByIdInternalAsync(claimId);
    }

    private async Task<ClaimDto> GetByIdInternalAsync(Guid claimId)
    {
        var claim = await _db.Claims
            .Include(c => c.Owner)
            .Include(c => c.Lines)
            .Include(c => c.Decisions).ThenInclude(d => d.DecidedBy)
            .FirstAsync(c => c.Id == claimId);
        return ClaimDto.FromEntity(claim);
    }
}
