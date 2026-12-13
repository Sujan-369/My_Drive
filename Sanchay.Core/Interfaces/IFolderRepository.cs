using Sanchay.Core.Entities;

namespace Sanchay.Core.Interfaces;

public interface IFolderRepository
{
    Task<Folder?> GetByIdAsync(Guid id);
    Task<IReadOnlyList<Folder>> GetByParentIdAsync(Guid? parentFolderId);
    Task AddAsync(Folder folder);
    Task SaveChangesAsync();
    Task<IReadOnlyList<Folder>> GetDeletedAsync();
    Task<Folder?> GetDeletedByIdAsync(Guid id);
    Task DeletePermanentAsync(Folder folder);
    Task<IReadOnlyList<Folder>> GetDescendantsAsync(Guid rootId);
    void DeleteRange(IEnumerable<Folder> folders);
    Task<IReadOnlyList<Folder>> GetStarredAsync();
    Task<IReadOnlyList<Folder>> SearchAsync(string term);

    /// <summary>True if candidateId is folderId itself or anywhere inside its subtree.</summary>
    Task<bool> IsSelfOrDescendantAsync(Guid folderId, Guid candidateId);
}
