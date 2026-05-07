namespace ExpenseClaim.Domain.Entities;
public class ClaimDecision
{
    public Guid Id { get; set; }
    public Guid ClaimId { get; set; }
    public Guid DecidedByUserId { get; set; }
    public string Decision { get; set; } = string.Empty;
    public string Comment { get; set; } = string.Empty;
    public DateTime DecidedAt { get; set; }
    public Claim Claim { get; set; } = null!;
    public User DecidedBy { get; set; } = null!;
}
