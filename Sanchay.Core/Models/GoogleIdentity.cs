namespace Sanchay.Core.Models;

public sealed record GoogleIdentity(
    string Subject,
    string Email,
    string DisplayName,
    string? PictureUrl
);
