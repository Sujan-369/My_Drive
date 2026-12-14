namespace Sanchay.Core.Models;

public static class FileKinds
{
    private static readonly Dictionary<string, string> ByExtension = Build();

    public static string Label(string fileName)
    {
        var extension = Path.GetExtension(fileName).TrimStart('.').ToLowerInvariant();
        return ByExtension.GetValueOrDefault(extension, "Other");
    }

    private static Dictionary<string, string> Build()
    {
        var map = new Dictionary<string, string>();

        void Add(string label, params string[] extensions)
        {
            foreach (var extension in extensions)
                map[extension] = label;
        }

        Add("PDF", "pdf");
        Add("Document", "doc", "docx", "odt", "rtf", "txt", "md");
        Add("Spreadsheet", "xls", "xlsx", "csv", "ods");
        Add("Presentation", "ppt", "pptx", "odp", "key");
        Add("Image", "jpg", "jpeg", "png", "gif", "svg", "webp", "bmp", "heic");
        Add("Video", "mp4", "mov", "avi", "mkv", "webm");
        Add("Audio", "mp3", "wav", "flac", "m4a", "ogg");
        Add("Archive", "zip", "rar", "7z", "tar", "gz");
        Add("Code", "json", "xml", "yml", "yaml", "js", "ts", "tsx", "py", "cs", "html", "css", "sql");
        return map;
    }
}