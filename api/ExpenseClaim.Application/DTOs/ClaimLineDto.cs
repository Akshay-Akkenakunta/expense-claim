using ExpenseClaim.Domain.Entities;
using ExpenseClaim.Domain.Enums;
namespace ExpenseClaim.Application.DTOs;
public class ClaimLineDto
{
    public Guid Id { get; set; }
    public DateTime LineDate { get; set; }
    public ExpenseCategory Category { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string? Note { get; set; }

    public static ClaimLineDto FromEntity(ClaimLine line) => new()
    {
        Id = line.Id,
        LineDate = line.LineDate,
        Category = line.Category,
        Description = line.Description,
        Amount = line.Amount,
        Note = line.Note
    };
}
