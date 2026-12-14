using Microsoft.EntityFrameworkCore;
using Sanchay.Core.Entities;
using Sanchay.Infrastructure.Data;

namespace Sanchay.Infrastructure.Repositories;

internal static class FolderAccess
{
    /// <summary>
    /// True when the user holds a live share on this folder or on any folder above it.
    /// A share on a folder covers everything inside it.
    /// </summary>
    public static async Task<bool> HasSharedAccessAsync(ApplicationDbContext db, Guid userId, Guid folderId)
    {
        var visited = new HashSet<Guid>();
        Guid? currentId = folderId;

        while (currentId is { } id && visited.Add(id))
        {
            var shared = await db.Shares.AnyAsync(s =>
                s.ResourceType == ShareResourceType.Folder
                && s.ResourceId == id
                && s.SharedWithUserId == userId
                && (s.ExpiresAt == null || s.ExpiresAt > DateTime.UtcNow)
            );
            if (shared)
                return true;

            currentId = await db
                .Folders.IgnoreQueryFilters()
                .Where(f => f.Id == id)
                .Select(f => f.ParentFolderId)
                .FirstOrDefaultAsync();
        }
        return false;
    }
}