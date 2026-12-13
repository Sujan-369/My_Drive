using Sanchay.Core.Entities;

namespace Sanchay.Core.Interfaces;

public interface IPermissionService
{
    Task<bool> CanEditAsync(
        ShareResourceType resourceType,
        Guid resourceId,
        Guid resourceOrganizationId
    );

    Task<bool> CanShareAsync(
        ShareResourceType resourceType,
        Guid resourceId,
        Guid resourceOrganizationId
    );
}