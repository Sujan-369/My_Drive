using Sanchay.Core.Interfaces;

namespace Sanchay.Auth;

public sealed class CurrentOrganizationProvider(IHttpContextAccessor httpContextAccessor) : ICurrentOrganizationProvider
{
    public Guid OrganizationId
    {
        get
        {
            var claim = httpContextAccessor.HttpContext?.User.FindFirst("org_id")?.Value;
            return claim is not null && Guid.TryParse(claim, out var id) ? id : Guid.Empty;
        }
    }
}