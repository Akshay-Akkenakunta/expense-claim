namespace ExpenseClaim.Application.DTOs;
public class UpdateClaimDto
{
    public string Title { get; set; } = string.Empty;
    public DateTime PeriodFrom { get; set; }
    public DateTime PeriodTo { get; set; }
    public string Currency { get; set; } = string.Empty;
    public List<CreateClaimLineDto> Lines { get; set; } = new();
}
