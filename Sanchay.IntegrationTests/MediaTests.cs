using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Xunit;

namespace Sanchay.IntegrationTests;

[Collection("api")]
public sealed class MediaTests(ApiFactory factory) : ApiTestBase(factory)
{
    private sealed record UrlDto(string Url, string ContentType);

    private sealed record FileDto(Guid Id, string Name, string? ThumbnailUrl);

    private sealed record FolderDto(Guid Id, string Name);

    private sealed record ShareInfoDto(Guid ShareId);

    private static async Task<Guid> UploadOkAsync(TestUser user, Guid? folderId, string fileName = "photo.png")
    {
        var response = await UploadAsync(user, folderId, fileName);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<IdDto>())!.Id;
    }

    private static Task<HttpResponseMessage> PutThumbnailAsync(TestUser user, Guid fileId)
    {
        var form = new MultipartFormDataContent();
        var part = new ByteArrayContent(new byte[16]);
        part.Headers.ContentType = new MediaTypeHeaderValue("image/webp");
        form.Add(part, "thumbnail", "thumbnail.webp");
        return user.Client.PutAsync($"/api/files/{fileId}/thumbnail", form);
    }

    [Fact]
    public async Task Owner_GetsAReadUrl_WithTheRightContentType()
    {
        var owner = await CreateUserAsync();
        var fileId = await UploadOkAsync(owner, null);

        var response = await owner.Client.GetAsync($"/api/files/{fileId}/url");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<UrlDto>();
        Assert.Equal("image/png", body!.ContentType);
        Assert.False(string.IsNullOrWhiteSpace(body.Url));
    }

    [Fact]
    public async Task DownloadFlag_AsksForAnAttachment()
    {
        var owner = await CreateUserAsync();
        var fileId = await UploadOkAsync(owner, null);

        var body = await owner.Client.GetFromJsonAsync<UrlDto>($"/api/files/{fileId}/url?download=true");

        Assert.Contains("download=True", body!.Url);
    }

    [Fact]
    public async Task AnotherOrganization_CannotGetAReadUrl()
    {
        var owner = await CreateUserAsync();
        var stranger = await CreateUserAsync();
        var fileId = await UploadOkAsync(owner, null);

        var response = await stranger.Client.GetAsync($"/api/files/{fileId}/url");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task FileList_HasThumbnailUrlsForImagesOnly()
    {
        var owner = await CreateUserAsync();
        await UploadOkAsync(owner, null, "photo.png");
        await UploadOkAsync(owner, null, "notes.txt");

        var files = await owner.Client.GetFromJsonAsync<List<FileDto>>("/api/files");

        Assert.NotNull(files!.Single(f => f.Name == "photo.png").ThumbnailUrl);
        Assert.Null(files.Single(f => f.Name == "notes.txt").ThumbnailUrl);
    }

    [Fact]
    public async Task SharedFolder_LetsTheRecipientBrowseAndPreviewNestedFiles()
    {
        var owner = await CreateUserAsync();
        var guest = await CreateUserAsync();
        var outer = await CreateFolderAsync(owner, "Outer");
        var inner = await CreateFolderAsync(owner, "Inner", outer);
        var fileId = await UploadOkAsync(owner, inner);
        await ShareFolderAsync(owner, outer, guest, "Viewer");

        var folders = await guest.Client.GetFromJsonAsync<List<FolderDto>>($"/api/folders?parentFolderId={outer}");
        var files = await guest.Client.GetFromJsonAsync<List<FileDto>>($"/api/files?folderId={inner}");
        var url = await guest.Client.GetAsync($"/api/files/{fileId}/url");

        Assert.Contains(folders!, f => f.Id == inner);
        Assert.Contains(files!, f => f.Id == fileId);
        Assert.Equal(HttpStatusCode.OK, url.StatusCode);
    }

    [Fact]
    public async Task UnsharedFolder_IsInvisibleToOthers()
    {
        var owner = await CreateUserAsync();
        var stranger = await CreateUserAsync();
        var folder = await CreateFolderAsync(owner, "Private");
        var fileId = await UploadOkAsync(owner, folder);

        var files = await stranger.Client.GetFromJsonAsync<List<FileDto>>($"/api/files?folderId={folder}");
        var url = await stranger.Client.GetAsync($"/api/files/{fileId}/url");

        Assert.Empty(files!);
        Assert.Equal(HttpStatusCode.NotFound, url.StatusCode);
    }

    [Fact]
    public async Task OwnerCanSetAThumbnail_ButAViewerCannot()
    {
        var owner = await CreateUserAsync();
        var viewer = await CreateUserAsync();
        var folder = await CreateFolderAsync(owner, "Photos");
        var fileId = await UploadOkAsync(owner, folder);
        await ShareFolderAsync(owner, folder, viewer, "Viewer");

        var asOwner = await PutThumbnailAsync(owner, fileId);
        var asViewer = await PutThumbnailAsync(viewer, fileId);

        Assert.Equal(HttpStatusCode.OK, asOwner.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, asViewer.StatusCode);
    }

    [Fact]
    public async Task ShareList_IsHiddenFromRecipients()
    {
        var owner = await CreateUserAsync();
        var guest = await CreateUserAsync();
        var fileId = await UploadOkAsync(owner, null, "report.txt");
        var share = await owner.Client.PostAsJsonAsync(
            $"/api/files/{fileId}/share",
            new { recipientEmail = guest.User.Email, permission = "Viewer" }
        );
        Assert.Equal(HttpStatusCode.OK, share.StatusCode);

        var asGuest = await guest.Client.GetFromJsonAsync<List<ShareInfoDto>>($"/api/files/{fileId}/shares");
        var asOwner = await owner.Client.GetFromJsonAsync<List<ShareInfoDto>>($"/api/files/{fileId}/shares");

        Assert.Empty(asGuest!);
        Assert.Single(asOwner!);
    }
}