using System.Security.Claims;
using ExpenseClaim.Application.DTOs;
using ExpenseClaim.Application.Services;
using ExpenseClaim.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ExpenseClaim.Api.Controllers;

[ApiController]
[Route("api/claims")]
[Authorize]
public class ClaimsController : ControllerBase
{
    private readonly IClaimsService _claims;

    public ClaimsController(IClaimsService claims) => _claims = claims;

    private Guid CurrentUserId =>
        Guid.Parse(User.FindFirstValue(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub)!);

    private UserRole CurrentRole =>
        Enum.Parse<UserRole>(User.FindFirstValue(ClaimTypes.Role)!);

    [HttpGet]
    public async Task<ActionResult<PagedResult<ClaimDto>>> List([FromQuery] ClaimFilterDto filter)
        => Ok(await _claims.ListAsync(filter, CurrentUserId, CurrentRole));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ClaimDto>> GetById(Guid id)
        => Ok(await _claims.GetByIdAsync(id, CurrentUserId, CurrentRole));

    [HttpPost]
    [Authorize(Roles = "Employee")]
    public async Task<ActionResult<ClaimDto>> Create([FromBody] CreateClaimDto dto)
    {
        var result = await _claims.CreateAsync(dto, CurrentUserId);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Employee")]
    public async Task<ActionResult<ClaimDto>> Update(Guid id, [FromBody] UpdateClaimDto dto)
        => Ok(await _claims.UpdateAsync(id, dto, CurrentUserId));

    [HttpPost("{id:guid}/submit")]
    [Authorize(Roles = "Employee")]
    public async Task<ActionResult<ClaimDto>> Submit(Guid id)
        => Ok(await _claims.SubmitAsync(id, CurrentUserId));

    [HttpPost("{id:guid}/approve")]
    [Authorize(Roles = "Manager")]
    public async Task<ActionResult<ClaimDto>> Approve(Guid id, [FromBody] DecisionDto dto)
        => Ok(await _claims.ApproveAsync(id, CurrentUserId, dto.Comment));

    [HttpPost("{id:guid}/reject")]
    [Authorize(Roles = "Manager")]
    public async Task<ActionResult<ClaimDto>> Reject(Guid id, [FromBody] DecisionDto dto)
        => Ok(await _claims.RejectAsync(id, CurrentUserId, dto.Comment ?? string.Empty));
}
