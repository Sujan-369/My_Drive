namespace Sanchay.Core.Models;

public static class BlobPaths
{
    public static string Thumbnail(Guid organizationId, Guid fileId) => $"{organizationId}/thumbs/{fileId}.webp";
}