using ExpenseClaim.Application.DTOs;
using ExpenseClaim.Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace ExpenseClaim.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _auth;

    public AuthController(IAuthService auth) => _auth = auth;

    [HttpPost("login")]
    public async Task<ActionResult<LoginResponseDto>> Login([FromBody] LoginRequestDto dto)
    {
        var result = await _auth.LoginAsync(dto);
        return Ok(result);
    }
}
