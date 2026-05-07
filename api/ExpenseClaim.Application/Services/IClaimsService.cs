using ExpenseClaim.Application.DTOs;
using ExpenseClaim.Domain.Enums;
namespace ExpenseClaim.Application.Services;
public interface IClaimsService
{
    Task<ClaimDto> CreateAsync(CreateClaimDto dto, Guid userId);
    Task<ClaimDto> UpdateAsync(Guid claimId, UpdateClaimDto dto, Guid userId);
    Task<ClaimDto> GetByIdAsync(Guid claimId, Guid userId, UserRole role);
    Task<PagedResult<ClaimDto>> ListAsync(ClaimFilterDto filter, Guid userId, UserRole role);
    Task<ClaimDto> SubmitAsync(Guid claimId, Guid userId);
    Task<ClaimDto> ApproveAsync(Guid claimId, Guid managerId, string? comment);
    Task<ClaimDto> RejectAsync(Guid claimId, Guid managerId, string comment);
}
