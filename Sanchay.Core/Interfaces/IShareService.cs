using Sanchay.Core.Entities;
using Sanchay.Core.Models;

namespace Sanchay.Core.Interfaces;

public interface IShareService
{
    Task<ShareGrantResult> GrantAsync(
        ShareResourceType resourceType,
        Guid resourceId,
        string resourceName,
        string recipientEmail,
        string permissionName
    );
}