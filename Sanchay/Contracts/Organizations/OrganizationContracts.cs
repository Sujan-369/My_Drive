namespace Sanchay.Contracts.Organizations;

public sealed record StorageUsageResponse(long TotalBytes, long LimitBytes);

public sealed record UploadPolicyResponse(long MaxFileBytes, IReadOnlyList<string> BlockedExtensions);

public sealed record TypeBreakdown(string Kind, int Count, long Bytes);

public sealed record LargestFile(Guid Id, string Name, long Size);

public sealed record DailyCount(DateOnly Date, int Count);

public sealed record InsightsResponse(
    int TotalFiles,
    long TotalBytes,
    long TrashBytes,
    long LimitBytes,
    IReadOnlyList<TypeBreakdown> ByType,
    IReadOnlyList<LargestFile> Largest,
    IReadOnlyList<DailyCount> UploadsByDay
);