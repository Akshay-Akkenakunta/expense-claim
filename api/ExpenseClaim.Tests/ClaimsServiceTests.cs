using ExpenseClaim.Application.DTOs;
using ExpenseClaim.Application.Services;
using ExpenseClaim.Domain.Entities;
using ExpenseClaim.Domain.Enums;
using ExpenseClaim.Infrastructure.Data;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace ExpenseClaim.Tests;

public class ClaimsServiceTests : IDisposable
{
    private readonly ExpenseClaimDbContext _db;
    private readonly ClaimsService _service;

    private static readonly Guid ManagerId = Guid.Parse("11111111-1111-1111-1111-111111111111");
    private static readonly Guid Emp1Id = Guid.Parse("22222222-2222-2222-2222-222222222222");
    private static readonly Guid Emp2Id = Guid.Parse("33333333-3333-3333-3333-333333333333");

    public ClaimsServiceTests()
    {
        var options = new DbContextOptionsBuilder<ExpenseClaimDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        _db = new ExpenseClaimDbContext(options);
        _service = new ClaimsService(_db, NullLogger<ClaimsService>.Instance);
        SeedUsers();
    }

    private void SeedUsers()
    {
        _db.Users.AddRange(
            new User { Id = ManagerId, Email = "manager@test.com", PasswordHash = "h", Role = UserRole.Manager, DisplayName = "Manager" },
            new User { Id = Emp1Id, Email = "emp1@test.com", PasswordHash = "h", Role = UserRole.Employee, DisplayName = "Employee 1" },
            new User { Id = Emp2Id, Email = "emp2@test.com", PasswordHash = "h", Role = UserRole.Employee, DisplayName = "Employee 2" }
        );
        _db.SaveChanges();
    }

    private async Task<Guid> CreateDraftClaimAsync(Guid userId, decimal lineAmount)
    {
        var result = await _service.CreateAsync(new CreateClaimDto
        {
            Title = "Test Claim",
            PeriodFrom = DateTime.Today,
            PeriodTo = DateTime.Today.AddDays(5),
            Currency = "USD",
            Lines = new List<CreateClaimLineDto>
            {
                new() { LineDate = DateTime.Today, Category = ExpenseCategory.Travel, Description = "Test", Amount = lineAmount }
            }
        }, userId);
        return result.Id;
    }

    [Fact]
    public async Task SubmitAsync_RecomputesTotalIgnoringClient()
    {
        var claimId = await CreateDraftClaimAsync(Emp1Id, 200m);

        // Directly overwrite Total to simulate a stale or malicious client-supplied value
        var claim = await _db.Claims.FindAsync(claimId);
        claim!.Total = 999m;
        await _db.SaveChangesAsync();

        var result = await _service.SubmitAsync(claimId, Emp1Id);

        Assert.Equal(200m, result.Total);
    }

    [Fact]
    public async Task SubmitAsync_RejectsWhenTotalExceeds5000()
    {
        var claimId = await CreateDraftClaimAsync(Emp1Id, 5001m);

        await Assert.ThrowsAsync<ValidationException>(() => _service.SubmitAsync(claimId, Emp1Id));
    }

    [Fact]
    public async Task SubmitAsync_RejectsNonDraft()
    {
        var claimId = await CreateDraftClaimAsync(Emp1Id, 100m);
        await _service.SubmitAsync(claimId, Emp1Id);

        var ex = await Assert.ThrowsAsync<ValidationException>(() => _service.SubmitAsync(claimId, Emp1Id));
        Assert.Contains("Draft", ex.Message);

        var claim = await _db.Claims.FindAsync(claimId);
        Assert.Equal(ClaimStatus.Submitted, claim!.Status);
    }

    [Fact]
    public async Task ApproveAsync_RecordsDecisionAtomically()
    {
        var claimId = await CreateDraftClaimAsync(Emp1Id, 100m);
        await _service.SubmitAsync(claimId, Emp1Id);

        await _service.ApproveAsync(claimId, ManagerId, "Looks good");

        var claim = await _db.Claims.FindAsync(claimId);
        var decision = await _db.ClaimDecisions.FirstOrDefaultAsync(d => d.ClaimId == claimId);

        Assert.Equal(ClaimStatus.Approved, claim!.Status);
        Assert.NotNull(decision);
        Assert.Equal(ManagerId, decision.DecidedByUserId);
        Assert.Equal("Approved", decision.Decision);
    }

    [Fact]
    public async Task RejectAsync_RequiresComment()
    {
        var claimId = await CreateDraftClaimAsync(Emp1Id, 100m);
        await _service.SubmitAsync(claimId, Emp1Id);

        await Assert.ThrowsAsync<ValidationException>(() => _service.RejectAsync(claimId, ManagerId, ""));
        await Assert.ThrowsAsync<ValidationException>(() => _service.RejectAsync(claimId, ManagerId, "   "));
    }

    [Fact]
    public async Task GetByIdAsync_BlocksCrossUserAccess()
    {
        var claimId = await CreateDraftClaimAsync(Emp1Id, 100m);

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            _service.GetByIdAsync(claimId, Emp2Id, UserRole.Employee));
    }

    public void Dispose() => _db.Dispose();
}
