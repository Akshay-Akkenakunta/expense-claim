using ExpenseClaim.Application.DTOs;
namespace ExpenseClaim.Application.Services;
public interface IAuthService
{
    Task<LoginResponseDto> LoginAsync(LoginRequestDto dto);
}
