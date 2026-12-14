using System.ComponentModel;
using System.Text.Json.Serialization;

namespace VinylPlayer;

public interface IArtSource
{
    string ArtKey { get; }
    string ArtPath { get; }
}

public sealed class Track : INotifyPropertyChanged, IArtSource
{
    public event PropertyChangedEventHandler? PropertyChanged;
    void Raise(string name) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));

    public string Path { get; set; } = "";
    public string Title { get; set; } = "";
    public string Artist { get; set; } = "";
    public string AlbumArtist { get; set; } = "";
    public string Album { get; set; } = "";
    public string Genre { get; set; } = "";
    public uint Number { get; set; }
    public long DurationMs { get; set; }
    public string Format { get; set; } = "";
    public string Quality { get; set; } = "";
    public int Bitrate { get; set; }
    public int SampleRate { get; set; }
    public int BitDepth { get; set; }
    public long Size { get; set; }
    public DateTime Added { get; set; }

    bool _favorite;
    public bool Favorite
    {
        get => _favorite;
        set { if (_favorite == value) return; _favorite = value; Raise(nameof(Favorite)); Raise(nameof(Heart)); }
    }

    bool _playing;
    [JsonIgnore]
    public bool IsPlaying
    {
        get => _playing;
        set { if (_playing == value) return; _playing = value; Raise(nameof(IsPlaying)); }
    }

    [JsonIgnore] public string Heart => Favorite ? "♥" : "♡";
    [JsonIgnore] public string DurationText => Fmt.Time(DurationMs);
    [JsonIgnore] public string NumberText => Number > 0 ? Number.ToString() : "";
    [JsonIgnore] public string GroupArtist => AlbumArtist.Length > 0 ? AlbumArtist : Artist;
    [JsonIgnore] public string ArtistName => GroupArtist.Length > 0 ? GroupArtist : "Unknown Artist";
    [JsonIgnore] public string GenreName => Genre.Length > 0 ? Genre : "Unknown Genre";

    string Folder => System.IO.Path.GetDirectoryName(Path) ?? "";
    // Tracks without an album tag are grouped per folder so unrelated files don't merge into one album.
    [JsonIgnore] public string AlbumKey => Album.Length > 0 ? $"{GroupArtist}|{Album}" : $"{GroupArtist}|\u0001{Folder}";
    [JsonIgnore] public string AlbumTitle => Album.Length > 0 ? Album : (System.IO.Path.GetFileName(Folder) is { Length: > 0 } f ? f : "Unknown Album");
    [JsonIgnore] public string ArtKey => AlbumKey;
    [JsonIgnore] public string ArtPath => Path;
}

public sealed class CardVM : IArtSource
{
    public string Kind { get; init; } = "";
    public string Arg { get; init; } = "";
    public string Title { get; init; } = "";
    public string Subtitle { get; init; } = "";
    public string ArtKey { get; init; } = "";
    public string ArtPath { get; init; } = "";
}

public sealed class Playlist
{
    public string Name { get; set; } = "";
    public List<string> Paths { get; set; } = new();
}

public static class Fmt
{
    public static string Time(long ms)
    {
        if (ms <= 0) return "0:00";
        var t = TimeSpan.FromMilliseconds(ms);
        return t.TotalHours >= 1 ? $"{(int)t.TotalHours}:{t.Minutes:00}:{t.Seconds:00}" : $"{t.Minutes}:{t.Seconds:00}";
    }

    public static string Size(long bytes)
    {
        if (bytes <= 0) return "—";
        double mb = bytes / 1048576.0;
        return mb >= 1024 ? $"{mb / 1024:0.##} GB" : $"{mb:0.#} MB";
    }
}
