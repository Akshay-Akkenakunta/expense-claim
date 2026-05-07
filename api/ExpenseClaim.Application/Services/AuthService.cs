using ExpenseClaim.Application.DTOs;
using ExpenseClaim.Infrastructure.Data;
using ExpenseClaim.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;

namespace ExpenseClaim.Application.Services;

public class AuthService : IAuthService
{
    private readonly ExpenseClaimDbContext _db;
    private readonly JwtTokenService _jwt;

    public AuthService(ExpenseClaimDbContext db, JwtTokenService jwt)
    {
        _db = db;
        _jwt = jwt;
    }

    public async Task<LoginResponseDto> LoginAsync(LoginRequestDto dto)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email);

        if (user == null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("Invalid email or password.");

        return new LoginResponseDto
        {
            Token = _jwt.GenerateToken(user),
            Email = user.Email,
            Role = user.Role.ToString(),
            DisplayName = user.DisplayName,
            UserId = user.Id
        };
    }
}
