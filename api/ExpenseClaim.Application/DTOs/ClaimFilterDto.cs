using ExpenseClaim.Domain.Enums;
namespace ExpenseClaim.Application.DTOs;
public class ClaimFilterDto
{
    public ClaimStatus? Status { get; set; }
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
