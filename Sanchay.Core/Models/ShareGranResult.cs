using Sanchay.Core.Entities;

namespace Sanchay.Core.Models;

public sealed record ShareGrantResult(
    ServiceResult Outcome,
    Share? Share = null,
    bool Changed = false,
    SharePermission? PreviousPermission = null
);