using Sanchay.Core.Entities;
using Sanchay.Core.Models;

namespace Sanchay.Core.Interfaces;

public interface IShareRepository
{
    Task AddAsync(Share share);
    Task<IReadOnlyList<SharedResourceInfo>> GetSharedWithMeAsync(Guid userId);
    Task<HashSet<Guid>> GetSharedResourceIdsAsync(
        Guid sharedByUserId,
        ShareResourceType resourceType
    );
    Task<IReadOnlyList<ShareWithUserInfo>> GetSharesForResourceAsync(
        ShareResourceType resourceType,
        Guid resourceId
    );
    Task<Share?> GetAsync(ShareResourceType resourceType, Guid resourceId, Guid sharedWithUserId);
    Task SaveChangesAsync();
}
