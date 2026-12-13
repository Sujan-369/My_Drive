using Sanchay.Core.Entities;

namespace Sanchay.Core.Interfaces;

public interface IActivityLogRepository
{
    Task AddAsync(ActivityLog log);
    Task<IReadOnlyList<ActivityLog>> GetRecentAsync(int take, DateTime? after);
}
