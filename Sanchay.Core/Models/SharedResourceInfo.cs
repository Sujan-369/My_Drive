using Sanchay.Core.Entities;

namespace Sanchay.Core.Models;

public sealed record SharedResourceInfo(
    Guid ShareId,
    ShareResourceType ResourceType,
    Guid ResourceId,
    string ResourceName,
    string SharedByEmail,
    string SharedByName,
    string? SharedByPictureUrl,
    SharePermission Permission,
    DateTime SharedAt);
