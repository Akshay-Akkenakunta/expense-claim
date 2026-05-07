using ExpenseClaim.Domain.Enums;
namespace ExpenseClaim.Domain.Entities;
public class Claim
{
    public Guid Id { get; set; }
    public Guid OwnerUserId { get; set; }
    public string Title { get; set; } = string.Empty;
    public DateTime PeriodFrom { get; set; }
    public DateTime PeriodTo { get; set; }
    public string Currency { get; set; } = string.Empty;
    public ClaimStatus Status { get; set; } = ClaimStatus.Draft;
    public decimal Total { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public User Owner { get; set; } = null!;
    public ICollection<ClaimLine> Lines { get; set; } = new List<ClaimLine>();
    public ICollection<ClaimDecision> Decisions { get; set; } = new List<ClaimDecision>();
}
