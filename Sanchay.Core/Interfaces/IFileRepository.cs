using Sanchay.Core.Entities;
using Sanchay.Core.Models;

namespace Sanchay.Core.Interfaces;

public interface IFileRepository
{
    Task<DriveFile?> GetByIdAsync(Guid id);
    Task<IReadOnlyList<DriveFile>> GetByFolderIdAsync(Guid? folderId);
    Task AddAsync(DriveFile file);
    Task SaveChangesAsync();
    Task<IReadOnlyList<DriveFile>> GetDeletedAsync();
    Task<DriveFile?> GetDeletedByIdAsync(Guid id);
    Task DeletePermanentAsync(DriveFile file);
    Task<IReadOnlyList<DriveFile>> GetByFolderIdsAsync(IEnumerable<Guid> folderIds);
    void DeleteRange(IEnumerable<DriveFile> files);
    Task<IReadOnlyList<DriveFile>> GetStarredAsync();
    Task<long> GetTotalSizeAsync();
    Task<IReadOnlyList<DriveFile>> GetRecentAsync(int take, DateTime? after);
    Task<IReadOnlyList<DriveFile>> SearchAsync(string term);
    Task<long> GetTotalSizeIncludingTrashAsync();
    Task<IReadOnlyList<FileStat>> GetStatsAsync();
}