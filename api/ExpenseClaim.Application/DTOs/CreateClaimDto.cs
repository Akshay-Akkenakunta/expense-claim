namespace ExpenseClaim.Application.DTOs;
public class CreateClaimDto
{
    public string Title { get; set; } = string.Empty;
    public DateTime PeriodFrom { get; set; }
    public DateTime PeriodTo { get; set; }
    public string Currency { get; set; } = string.Empty;
    public List<CreateClaimLineDto> Lines { get; set; } = new();
}
