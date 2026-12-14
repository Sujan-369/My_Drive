using Microsoft.EntityFrameworkCore;
using Sanchay.Core.Entities;
using Sanchay.Core.Interfaces;
using Sanchay.Infrastructure.Data;

namespace Sanchay.Infrastructure.Repositories;

public sealed class FolderRepository(
    ApplicationDbContext dbContext,
    ICurrentOrganizationProvider currentOrganizationProvider,
    ICurrentUserProvider currentUserProvider
) : IFolderRepository
{
    public async Task<Folder?> GetByIdAsync(Guid id)
    {
        var ownFolder = await dbContext.Folders.FirstOrDefaultAsync(f => f.Id == id);
        if (ownFolder is not null)
            return ownFolder;

        // Not in your own org: allowed only if it, or a folder above it, was shared with you.
        var candidate = await dbContext
            .Folders.IgnoreQueryFilters()
            .FirstOrDefaultAsync(f => f.Id == id && !f.IsDeleted);
        if (candidate is null)
            return null;

        var hasAccess = await FolderAccess.HasSharedAccessAsync(dbContext, currentUserProvider.UserId, id);
        return hasAccess ? candidate : null;
    }

    public async Task<IReadOnlyList<Folder>> GetByParentIdAsync(Guid? parentFolderId)
    {
        if (parentFolderId is { } parentId)
        {
            var parent = await GetByIdAsync(parentId);
            if (parent is not null && parent.OrganizationId != currentOrganizationProvider.OrganizationId)
            {
                // A folder shared in from another organization: list what is inside it.
                return await dbContext
                    .Folders.IgnoreQueryFilters()
                    .Where(f =>
                        f.ParentFolderId == parentId
                        && f.OrganizationId == parent.OrganizationId
                        && !f.IsDeleted
                    )
                    .OrderBy(f => f.Name)
                    .ToListAsync();
            }
        }

        return await dbContext
            .Folders.Where(f => f.ParentFolderId == parentFolderId)
            .OrderBy(f => f.Name)
            .ToListAsync();
    }

    public async Task AddAsync(Folder folder)
    {
        dbContext.Folders.Add(folder);
        await dbContext.SaveChangesAsync();
    }

    public async Task SaveChangesAsync() => await dbContext.SaveChangesAsync();

    public async Task<IReadOnlyList<Folder>> GetDeletedAsync() =>
        await dbContext
            .Folders.IgnoreQueryFilters()
            .Where(f =>
                f.OrganizationId == currentOrganizationProvider.OrganizationId && f.IsDeleted
            )
            .OrderByDescending(f => f.DeletedAt)
            .ToListAsync();

    public async Task<Folder?> GetDeletedByIdAsync(Guid id) =>
        await dbContext
            .Folders.IgnoreQueryFilters()
            .FirstOrDefaultAsync(f =>
                f.Id == id
                && f.OrganizationId == currentOrganizationProvider.OrganizationId
                && f.IsDeleted
            );

    public async Task DeletePermanentAsync(Folder folder)
    {
        dbContext.Folders.Remove(folder);
        await dbContext.SaveChangesAsync();
    }

    public async Task<IReadOnlyList<Folder>> GetDescendantsAsync(Guid rootId)
    {
        var orgId = currentOrganizationProvider.OrganizationId;
        var all = await dbContext
            .Folders.IgnoreQueryFilters()
            .Where(f => f.OrganizationId == orgId)
            .ToListAsync();

        var result = new List<Folder>();
        var root = all.FirstOrDefault(f => f.Id == rootId);
        if (root is null)
            return result;

        var queue = new Queue<Folder>();
        queue.Enqueue(root);
        while (queue.Count > 0)
        {
            var current = queue.Dequeue();
            result.Add(current);
            foreach (var child in all.Where(f => f.ParentFolderId == current.Id))
                queue.Enqueue(child);
        }
        return result;
    }

    // Walks up from the candidate via parent pointers: one cheap query per level,
    // no org dependency, and the visited set guards against any pre-existing loop.
    public async Task<bool> IsSelfOrDescendantAsync(Guid folderId, Guid candidateId)
    {
        var visited = new HashSet<Guid>();
        Guid? currentId = candidateId;

        while (currentId is { } id && visited.Add(id))
        {
            if (id == folderId)
                return true;

            currentId = await dbContext
                .Folders.IgnoreQueryFilters()
                .Where(f => f.Id == id)
                .Select(f => f.ParentFolderId)
                .FirstOrDefaultAsync();
        }
        return false;
    }

    public void DeleteRange(IEnumerable<Folder> folders) => dbContext.Folders.RemoveRange(folders);

    public async Task<IReadOnlyList<Folder>> GetStarredAsync() =>
        await dbContext.Folders.Where(f => f.IsStarred).OrderBy(f => f.Name).ToListAsync();

    public async Task<IReadOnlyList<Folder>> SearchAsync(string term) =>
        await dbContext
            .Folders.Where(f => EF.Functions.ILike(f.Name, $"%{term}%"))
            .OrderByDescending(f => f.ModifiedAt)
            .ToListAsync();
}