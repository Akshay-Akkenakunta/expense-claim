using ExpenseClaim.Domain.Enums;
namespace ExpenseClaim.Domain.Entities;
public class User
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public UserRole Role { get; set; }
    public string DisplayName { get; set; } = string.Empty;
    public ICollection<Claim> Claims { get; set; } = new List<Claim>();
}
