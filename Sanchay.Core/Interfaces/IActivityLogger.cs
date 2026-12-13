using Sanchay.Core.Entities;

namespace Sanchay.Core.Interfaces;

public interface IActivityLogger
{
    Task LogAsync(ActivityAction action, ActivityResourceType resourceType, Guid resourceId, string resourceName);
}