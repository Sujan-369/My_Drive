namespace Sanchay.Core.Interfaces;

public interface IBlobStorageService
{
    Task<string> UploadAsync(Stream content, string blobPath, string contentType);
    Task<Stream> DownloadAsync(string blobPath);
    Task DeleteAsync(string blobPath);

    /// <summary>
    /// A read-only URL the browser can load directly (images, video, downloads) until it expires.
    /// Pure computation: no storage round trip.
    /// </summary>
    Uri GetReadUrl(string blobPath, string fileName, string contentType, bool asAttachment, DateTimeOffset expiresOn);
}