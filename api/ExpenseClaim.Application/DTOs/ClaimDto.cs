using ExpenseClaim.Domain.Entities;
using ExpenseClaim.Domain.Enums;
namespace ExpenseClaim.Application.DTOs;
public class ClaimDto
{
    public Guid Id { get; set; }
    public Guid OwnerUserId { get; set; }
    public string OwnerName { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public DateTime PeriodFrom { get; set; }
    public DateTime PeriodTo { get; set; }
    public string Currency { get; set; } = string.Empty;
    public ClaimStatus Status { get; set; }
    public decimal Total { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public List<ClaimLineDto> Lines { get; set; } = new();
    public List<ClaimDecisionDto> Decisions { get; set; } = new();

    public static ClaimDto FromEntity(Claim claim) => new()
    {
        Id = claim.Id,
        OwnerUserId = claim.OwnerUserId,
        OwnerName = claim.Owner?.DisplayName ?? string.Empty,
        Title = claim.Title,
        PeriodFrom = claim.PeriodFrom,
        PeriodTo = claim.PeriodTo,
        Currency = claim.Currency,
        Status = claim.Status,
        Total = claim.Total,
        CreatedAt = claim.CreatedAt,
        UpdatedAt = claim.UpdatedAt,
        Lines = claim.Lines?.Select(ClaimLineDto.FromEntity).ToList() ?? new(),
        Decisions = claim.Decisions?.Select(ClaimDecisionDto.FromEntity).ToList() ?? new()
    };
}
