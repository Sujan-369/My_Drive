using System.Security.Cryptography;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.StaticFiles;
using Sanchay.Contracts.Files;
using Sanchay.Contracts.Sharing;
using Sanchay.Core.Entities;
using Sanchay.Core.Interfaces;
using Sanchay.Core.Models;
using Sanchay.Filters;

namespace Sanchay.Controllers;

[ApiController]
[Route("api/files")]
public sealed class FilesController(
    IFileRepository fileRepository,
    IFolderService folderService,
    IBlobStorageService blobStorageService,
    ICurrentOrganizationProvider currentOrganizationProvider,
    ICurrentUserProvider currentUserProvider,
    IActivityLogger activityLogger,
    IPermissionService permissionService,
    IShareRepository shareRepository,
    IShareService shareService,
    IStorageQuotaService storageQuotaService,
    IUploadPolicy uploadPolicy,
    IUserRepository userRepository
) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<FileResponse>>> GetByFolder(
        [FromQuery] Guid? folderId
    )
    {
        var files = await fileRepository.GetByFolderIdAsync(folderId);
        var sharedIds = await shareRepository.GetSharedResourceIdsAsync(
            currentUserProvider.UserId,
            ShareResourceType.File
        );
        return Ok(files.Select(f => ToResponse(f, sharedIds.Contains(f.Id))));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<FileResponse>> GetById(Guid id)
    {
        var file = await fileRepository.GetByIdAsync(id);
        return file is null ? NotFound() : Ok(ToResponse(file));
    }

    [HttpGet("trash")]
    public async Task<ActionResult<IReadOnlyList<FileResponse>>> GetTrash()
    {
        var files = await fileRepository.GetDeletedAsync();
        return Ok(files.Select(f => ToResponse(f, false)));
    }

    [HttpGet("starred")]
    public async Task<ActionResult<IReadOnlyList<FileResponse>>> GetStarred()
    {
        var files = await fileRepository.GetStarredAsync();
        return Ok(files.Select(f => ToResponse(f, false)));
    }

    [HttpGet("recent")]
    public async Task<ActionResult<IReadOnlyList<FileResponse>>> GetRecent(
        [FromQuery] int take = 10
    )
    {
        var user = await userRepository.GetByIdAsync(currentUserProvider.UserId);
        var files = await fileRepository.GetRecentAsync(take, user?.LastRecentClearedAt);
        return Ok(files.Select(f => ToResponse(f)));
    }

    [HttpPost]
    [ServiceFilter(typeof(UploadSizeFilter))]
    public async Task<ActionResult<FileResponse>> Upload([FromForm] UploadFileRequest request)
    {
        var policy = uploadPolicy.Validate(request.File.FileName, request.File.Length);
        if (!policy.IsOk)
            return this.ToFailure(policy);

        var container = await folderService.ValidateContainerAsync(request.FolderId);
        if (!container.IsOk)
            return this.ToFailure(container);

        var capacity = await storageQuotaService.EnsureCapacityAsync(request.File.Length);
        if (!capacity.IsOk)
            return this.ToFailure(capacity);

        var orgId = currentOrganizationProvider.OrganizationId;
        var extension = Path.GetExtension(request.File.FileName);
        var blobPath = $"{orgId}/{Guid.NewGuid()}{extension}";

        await using var stream = request.File.OpenReadStream();
        using var buffered = new MemoryStream();
        await stream.CopyToAsync(buffered);
        buffered.Position = 0;

        var contentHash = Convert.ToHexString(await SHA256.HashDataAsync(buffered));
        buffered.Position = 0;

        // Constructing the entity validates the name, so do it before touching blob storage.
        var file = new DriveFile(
            orgId,
            currentUserProvider.UserId,
            request.File.FileName,
            request.FolderId,
            blobPath,
            request.File.Length,
            contentHash
        );

        await blobStorageService.UploadAsync(buffered, blobPath, request.File.ContentType);
        try
        {
            await fileRepository.AddAsync(file);
        }
        catch
        {
            await blobStorageService.DeleteAsync(blobPath);
            throw;
        }

        await activityLogger.LogAsync(
            ActivityAction.Uploaded,
            ActivityResourceType.File,
            file.Id,
            file.Name
        );

        return CreatedAtAction(nameof(GetById), new { id = file.Id }, ToResponse(file));
    }

    [HttpGet("{id:guid}/download")]
    public async Task<IActionResult> Download(Guid id)
    {
        var file = await fileRepository.GetByIdAsync(id);
        if (file is null)
            return NotFound();

        var currentVersion = file.Versions.First(v => v.Id == file.CurrentVersionId);
        var content = await blobStorageService.DownloadAsync(currentVersion.BlobPath);

        var contentTypeProvider = new FileExtensionContentTypeProvider();
        if (!contentTypeProvider.TryGetContentType(file.Name, out var contentType))
        {
            contentType = "application/octet-stream";
        }

        file.MarkAccessed();
        await fileRepository.SaveChangesAsync();

        return File(content, contentType, file.Name);
    }

    [HttpPut("{id:guid}/rename")]
    public async Task<ActionResult<FileResponse>> Rename(
        Guid id,
        [FromBody] RenameFileRequest request
    )
    {
        var file = await fileRepository.GetByIdAsync(id);
        if (file is null)
            return NotFound();
        if (
            !await permissionService.CanEditAsync(
                ShareResourceType.File,
                file.Id,
                file.OrganizationId
            )
        )
            return Forbid();

        file.Rename(request.Name);
        await fileRepository.SaveChangesAsync();
        await activityLogger.LogAsync(
            ActivityAction.Renamed,
            ActivityResourceType.File,
            file.Id,
            file.Name
        );
        return Ok(ToResponse(file));
    }

    [HttpPut("{id:guid}/move")]
    public async Task<ActionResult<FileResponse>> Move(Guid id, [FromBody] MoveFileRequest request)
    {
        var file = await fileRepository.GetByIdAsync(id);
        if (file is null)
            return NotFound();
        if (
            !await permissionService.CanEditAsync(
                ShareResourceType.File,
                file.Id,
                file.OrganizationId
            )
        )
            return Forbid();

        var check = await folderService.ValidateFileMoveAsync(file, request.NewFolderId);
        if (!check.IsOk)
            return this.ToFailure(check);

        file.MoveTo(request.NewFolderId);
        await fileRepository.SaveChangesAsync();
        await activityLogger.LogAsync(
            ActivityAction.Moved,
            ActivityResourceType.File,
            file.Id,
            file.Name
        );
        return Ok(ToResponse(file));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var file = await fileRepository.GetByIdAsync(id);
        if (file is null)
            return NotFound();
        if (
            !await permissionService.CanEditAsync(
                ShareResourceType.File,
                file.Id,
                file.OrganizationId
            )
        )
            return Forbid();

        file.Delete();
        await fileRepository.SaveChangesAsync();
        await activityLogger.LogAsync(
            ActivityAction.Deleted,
            ActivityResourceType.File,
            file.Id,
            file.Name
        );
        return NoContent();
    }

    [HttpPut("{id:guid}/restore")]
    public async Task<ActionResult<FileResponse>> Restore(Guid id)
    {
        var file = await fileRepository.GetDeletedByIdAsync(id);
        if (file is null)
            return NotFound();

        file.Restore();
        await fileRepository.SaveChangesAsync();
        await activityLogger.LogAsync(
            ActivityAction.Restored,
            ActivityResourceType.File,
            file.Id,
            file.Name
        );
        return Ok(ToResponse(file));
    }

    [HttpDelete("{id:guid}/permanent")]
    public async Task<IActionResult> DeletePermanent(Guid id)
    {
        var file = await fileRepository.GetDeletedByIdAsync(id);
        if (file is null)
            return NotFound();

        foreach (var version in file.Versions)
        {
            await blobStorageService.DeleteAsync(version.BlobPath);
        }
        await blobStorageService.DeleteAsync(BlobPaths.Thumbnail(file.OrganizationId, file.Id));
        await fileRepository.DeletePermanentAsync(file);
        return NoContent();
    }

    [HttpPut("{id:guid}/star")]
    public async Task<ActionResult<FileResponse>> Star(Guid id)
    {
        var file = await fileRepository.GetByIdAsync(id);
        if (file is null)
            return NotFound();
        if (
            !await permissionService.CanEditAsync(
                ShareResourceType.File,
                file.Id,
                file.OrganizationId
            )
        )
            return Forbid();

        file.Star();
        await fileRepository.SaveChangesAsync();
        return Ok(ToResponse(file));
    }

    [HttpPut("{id:guid}/unstar")]
    public async Task<ActionResult<FileResponse>> Unstar(Guid id)
    {
        var file = await fileRepository.GetByIdAsync(id);
        if (file is null)
            return NotFound();
        if (
            !await permissionService.CanEditAsync(
                ShareResourceType.File,
                file.Id,
                file.OrganizationId
            )
        )
            return Forbid();

        file.Unstar();
        await fileRepository.SaveChangesAsync();
        return Ok(ToResponse(file));
    }

    [HttpPost("{id:guid}/share")]
    public async Task<ActionResult<ShareResponse>> Share(
        Guid id,
        [FromBody] CreateShareRequest request
    )
    {
        var file = await fileRepository.GetByIdAsync(id);
        if (file is null)
            return NotFound();
        if (
            !await permissionService.CanShareAsync(
                ShareResourceType.File,
                file.Id,
                file.OrganizationId
            )
        )
            return Forbid();

        var grant = await shareService.GrantAsync(
            ShareResourceType.File,
            file.Id,
            file.Name,
            request.RecipientEmail,
            request.Permission
        );
        if (!grant.Outcome.IsOk)
            return this.ToFailure(grant.Outcome);

        return Ok(grant.ToResponse(request.RecipientEmail));
    }

    [HttpGet("{id:guid}/url")]
    public async Task<ActionResult<FileUrlResponse>> GetUrl(Guid id, [FromQuery] bool download = false)
    {
        var file = await fileRepository.GetByIdAsync(id);
        if (file is null)
            return NotFound();

        var version = file.Versions.First(v => v.Id == file.CurrentVersionId);
        var contentType = ContentTypeFor(file.Name);
        var expiresOn = UrlExpiry();
        var url = blobStorageService.GetReadUrl(version.BlobPath, file.Name, contentType, download, expiresOn);
        return Ok(new FileUrlResponse(url.ToString(), contentType, expiresOn));
    }

    [HttpPut("{id:guid}/thumbnail")]
    public async Task<ActionResult<FileUrlResponse>> PutThumbnail(Guid id, IFormFile thumbnail)
    {
        var file = await fileRepository.GetByIdAsync(id);
        if (file is null)
            return NotFound();
        if (!await permissionService.CanEditAsync(ShareResourceType.File, file.Id, file.OrganizationId))
            return Forbid();
        if (!IsThumbnailable(file.Name))
            return BadRequest(new { message = "This file type doesn't use thumbnails." });
        if (thumbnail.Length is 0 or > 512 * 1024)
            return BadRequest(new { message = "A thumbnail must be between 1 byte and 512 KB." });

        var path = BlobPaths.Thumbnail(file.OrganizationId, file.Id);
        await blobStorageService.DeleteAsync(path);
        await using var stream = thumbnail.OpenReadStream();
        await blobStorageService.UploadAsync(stream, path, "image/webp");

        var expiresOn = UrlExpiry();
        // A unique file name makes the URL unique, so browsers don't reuse a cached 404 for the old one.
        var url = blobStorageService.GetReadUrl(path, $"thumb-{DateTime.UtcNow.Ticks}.webp", "image/webp", false, expiresOn);
        return Ok(new FileUrlResponse(url.ToString(), "image/webp", expiresOn));
    }

    [HttpGet("{id:guid}/detail")]
    public async Task<ActionResult<FileDetailResponse>> GetDetail(Guid id)
    {
        var file = await fileRepository.GetByIdAsync(id);
        if (file is null)
            return NotFound();

        var versions = file
            .Versions.OrderByDescending(v => v.CreatedAt)
            .Select(v => new FileVersionResponse(v.Id, v.Size, v.CreatedAt))
            .ToList();

        file.MarkAccessed();
        await fileRepository.SaveChangesAsync();

        return Ok(
            new FileDetailResponse(
                file.Id,
                file.Name,
                file.FolderId,
                file.Size,
                file.CreatedAt,
                file.ModifiedAt,
                file.IsStarred,
                versions,
                file.OrganizationId == currentOrganizationProvider.OrganizationId
            )
        );
    }

    [HttpGet("{id:guid}/shares")]
    public async Task<ActionResult<IReadOnlyList<ShareInfoResponse>>> GetShares(Guid id)
    {
        var file = await fileRepository.GetByIdAsync(id);
        if (file is null)
            return NotFound();

        // Only the owning organization may see who else has access.
        if (file.OrganizationId != currentOrganizationProvider.OrganizationId)
            return Ok(Array.Empty<ShareInfoResponse>());

        var shares = await shareRepository.GetSharesForResourceAsync(ShareResourceType.File, id);
        return Ok(
            shares.Select(s => new ShareInfoResponse(
                s.ShareId,
                s.UserId,
                s.DisplayName,
                s.Email,
                s.PictureUrl,
                s.Permission.ToString(),
                s.SharedAt
            ))
        );
    }

    private static readonly FileExtensionContentTypeProvider ContentTypes = new();

    private static readonly HashSet<string> ThumbnailExtensions =
    [
        ".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".mp4", ".webm", ".mov", ".m4v", ".pdf",
    ];

    private static string ContentTypeFor(string fileName)
    {
        if (!ContentTypes.TryGetContentType(fileName, out var type))
            return "application/octet-stream";
        return type is "text/html" or "application/xhtml+xml" ? "text/plain" : type;
    }

    // Expires on a clock-hour boundary 1-2 hours out, so repeat requests in the same hour get the same URL.
    private static DateTimeOffset UrlExpiry()
    {
        var now = DateTimeOffset.UtcNow;
        return new DateTimeOffset(now.Year, now.Month, now.Day, now.Hour, 0, 0, TimeSpan.Zero).AddHours(2);
    }

    private static bool IsThumbnailable(string fileName) =>
        ThumbnailExtensions.Contains(Path.GetExtension(fileName).ToLowerInvariant());

    private string? ThumbnailUrl(DriveFile file) =>
        IsThumbnailable(file.Name)
            ? blobStorageService
                .GetReadUrl(BlobPaths.Thumbnail(file.OrganizationId, file.Id), "thumbnail.webp", "image/webp", false, UrlExpiry())
                .ToString()
            : null;

    private FileResponse ToResponse(DriveFile file, bool isShared = false) =>
        new(
            file.Id,
            file.Name,
            file.FolderId,
            file.Size,
            file.ContentHash,
            file.CreatedAt,
            file.ModifiedAt,
            file.DeletedAt,
            file.IsStarred,
            isShared,
            ThumbnailUrl(file)
        );
}
