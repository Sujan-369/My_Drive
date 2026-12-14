using Microsoft.AspNetCore.Mvc;
using Sanchay.Contracts.Organizations;
using Sanchay.Core.Interfaces;
using Sanchay.Core.Models;
using Sanchay.Core.Services;

namespace Sanchay.Controllers;

[ApiController]
[Route("api/organizations")]
public sealed class OrganizationsController(
    IFileRepository fileRepository,
    StorageQuotaOptions quota,
    IUploadPolicy uploadPolicy
) : ControllerBase
{
    [HttpGet("storage-usage")]
    public async Task<ActionResult<StorageUsageResponse>> GetStorageUsage()
    {
        // Same measure the upload quota enforces, so the number never contradicts an error.
        var totalBytes = await fileRepository.GetTotalSizeIncludingTrashAsync();
        return Ok(new StorageUsageResponse(totalBytes, quota.LimitBytes));
    }

    [HttpGet("upload-policy")]
    public ActionResult<UploadPolicyResponse> GetUploadPolicy() =>
        Ok(
            new UploadPolicyResponse(
                uploadPolicy.Options.MaxFileBytes,
                [.. uploadPolicy.Options.BlockedExtensions.Order()]
            )
        );

    [HttpGet("insights")]
    public async Task<ActionResult<InsightsResponse>> GetInsights()
    {
        var files = await fileRepository.GetStatsAsync();
        var withTrash = await fileRepository.GetTotalSizeIncludingTrashAsync();
        var totalBytes = files.Sum(f => f.Size);

        var byType = files
            .GroupBy(f => FileKinds.Label(f.Name))
            .Select(g => new TypeBreakdown(g.Key, g.Count(), g.Sum(f => f.Size)))
            .OrderByDescending(t => t.Bytes)
            .ToList();

        var largest = files
            .OrderByDescending(f => f.Size)
            .Take(5)
            .Select(f => new LargestFile(f.Id, f.Name, f.Size))
            .ToList();

        var today = DateTime.UtcNow.Date;
        var uploadsByDay = Enumerable
            .Range(0, 7)
            .Select(offset => today.AddDays(offset - 6))
            .Select(day => new DailyCount(DateOnly.FromDateTime(day), files.Count(f => f.CreatedAt.Date == day)))
            .ToList();

        return Ok(
            new InsightsResponse(
                files.Count,
                totalBytes,
                Math.Max(0, withTrash - totalBytes),
                quota.LimitBytes,
                byType,
                largest,
                uploadsByDay
            )
        );
    }
}