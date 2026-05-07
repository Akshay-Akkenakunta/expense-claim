using ExpenseClaim.Domain.Enums;
namespace ExpenseClaim.Domain.Entities;
public class ClaimLine
{
    public Guid Id { get; set; }
    public Guid ClaimId { get; set; }
    public DateTime LineDate { get; set; }
    public ExpenseCategory Category { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string? Note { get; set; }
    public Claim Claim { get; set; } = null!;
}
