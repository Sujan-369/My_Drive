namespace Sanchay.Core.Models;

public sealed record UploadPolicyOptions(long MaxFileBytes, IReadOnlySet<string> BlockedExtensions);