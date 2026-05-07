using ExpenseClaim.Domain.Enums;
namespace ExpenseClaim.Application.DTOs;
public class CreateClaimLineDto
{
    public DateTime LineDate { get; set; }
    public ExpenseCategory Category { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string? Note { get; set; }
}
