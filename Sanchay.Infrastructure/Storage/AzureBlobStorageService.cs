using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;
using Azure.Storage.Sas;
using Microsoft.Extensions.Configuration;
using Sanchay.Core.Interfaces;

namespace Sanchay.Infrastructure.Storage;

public sealed class AzureBlobStorageService : IBlobStorageService
{
    private const string ContainerName = "files";
    private readonly BlobContainerClient _containerClient;

    public AzureBlobStorageService(IConfiguration configuration)
    {
        var connectionString = configuration["Azure:BlobStorageConnectionString"]?.Trim()
            ?? throw new InvalidOperationException("Azure:BlobStorageConnectionString is not configured.");

        var serviceClient = new BlobServiceClient(connectionString);
        _containerClient = serviceClient.GetBlobContainerClient(ContainerName);
        _containerClient.CreateIfNotExists();
    }

    public async Task<string> UploadAsync(Stream content, string blobPath, string contentType)
    {
        var blobClient = _containerClient.GetBlobClient(blobPath);
        var options = new BlobUploadOptions
        {
            HttpHeaders = new BlobHttpHeaders { ContentType = contentType }
        };
        await blobClient.UploadAsync(content, options);
        return blobPath;
    }

    public async Task<Stream> DownloadAsync(string blobPath)
    {
        var blobClient = _containerClient.GetBlobClient(blobPath);
        var response = await blobClient.DownloadStreamingAsync();
        return response.Value.Content;
    }

    public async Task DeleteAsync(string blobPath)
    {
        var blobClient = _containerClient.GetBlobClient(blobPath);
        await blobClient.DeleteIfExistsAsync();
    }

    public Uri GetReadUrl(string blobPath, string fileName, string contentType, bool asAttachment, DateTimeOffset expiresOn)
    {
        var sas = new BlobSasBuilder
        {
            BlobContainerName = _containerClient.Name,
            BlobName = blobPath,
            Resource = "b",
            // Derived from the expiry, so one file gets one URL for a while and browsers can cache it.
            StartsOn = expiresOn.AddHours(-3),
            ExpiresOn = expiresOn,
            ContentType = contentType,
            CacheControl = "private, max-age=3600",
            ContentDisposition = $"{(asAttachment ? "attachment" : "inline")}; filename*=UTF-8''{Uri.EscapeDataString(fileName)}",
        };
        sas.SetPermissions(BlobSasPermissions.Read);
        return _containerClient.GetBlobClient(blobPath).GenerateSasUri(sas);
    }
}