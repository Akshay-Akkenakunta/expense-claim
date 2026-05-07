using ExpenseClaim.Domain.Entities;
namespace ExpenseClaim.Application.DTOs;
public class ClaimDecisionDto
{
    public Guid Id { get; set; }
    public string Decision { get; set; } = string.Empty;
    public string Comment { get; set; } = string.Empty;
    public DateTime DecidedAt { get; set; }
    public string DecidedBy { get; set; } = string.Empty;

    public static ClaimDecisionDto FromEntity(ClaimDecision d) => new()
    {
        Id = d.Id,
        Decision = d.Decision,
        Comment = d.Comment,
        DecidedAt = d.DecidedAt,
        DecidedBy = d.DecidedBy?.DisplayName ?? string.Empty
    };
}
