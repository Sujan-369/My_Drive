using System.Collections.Concurrent;
using Sanchay.Core.Interfaces;

namespace Sanchay.IntegrationTests;

public sealed class InMemoryBlobStorage : IBlobStorageService
{
    private readonly ConcurrentDictionary<string, byte[]> _blobs = new();

    public async Task<string> UploadAsync(Stream content, string blobPath, string contentType)
    {
        using var buffer = new MemoryStream();
        await content.CopyToAsync(buffer);
        _blobs[blobPath] = buffer.ToArray();
        return blobPath;
    }

    public Task<Stream> DownloadAsync(string blobPath) =>
        Task.FromResult<Stream>(new MemoryStream(_blobs[blobPath]));

    public Task DeleteAsync(string blobPath)
    {
        _blobs.TryRemove(blobPath, out _);
        return Task.CompletedTask;
    }

    public Uri GetReadUrl(string blobPath, string fileName, string contentType, bool asAttachment, DateTimeOffset expiresOn) =>
        new($"https://blob.test/{blobPath}?download={asAttachment}&exp={expiresOn.ToUnixTimeSeconds()}");
}