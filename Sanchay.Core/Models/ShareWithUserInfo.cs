using Sanchay.Core.Entities;

namespace Sanchay.Core.Models;

public sealed record ShareWithUserInfo(
    Guid ShareId,
    Guid UserId,
    string DisplayName,
    string Email,
    string? PictureUrl,
    SharePermission Permission,
    DateTime SharedAt
);
