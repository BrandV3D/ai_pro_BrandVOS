using System.Text.Json;

namespace VinylPlayer;

public sealed class Library
{
    public static readonly HashSet<string> AudioExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".mp3", ".mp2", ".mp1", ".flac", ".wav", ".wave", ".aif", ".aiff", ".aifc", ".caf", ".ogg", ".oga", ".opus",
        ".spx", ".m4a", ".m4b", ".mp4", ".aac", ".alac", ".wma", ".ape", ".wv", ".mpc", ".tta", ".tak", ".dsf", ".dff",
        ".mka", ".webm", ".ac3", ".eac3", ".dts", ".amr", ".awb", ".au", ".snd", ".mid", ".midi", ".mod", ".xm", ".it",
        ".s3m", ".3gp", ".ra", ".rm", ".voc", ".w64", ".oma", ".thd", ".mlp"
    };

    static readonly JsonSerializerOptions Json = new() { WriteIndented = false };

    public static string DataDir
    {
        get
        {
            var root = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
            var dir = System.IO.Path.Combine(root, "AURA");
            var old = System.IO.Path.Combine(root, "VinylPlayer");
            if (!Directory.Exists(dir) && Directory.Exists(old)) Directory.Move(old, dir);
            Directory.CreateDirectory(dir);
            return dir;
        }
    }

    static string FilePath => System.IO.Path.Combine(DataDir, "library.json");
    static string PlaylistPath => System.IO.Path.Combine(DataDir, "playlists.json");

    public List<Track> Tracks { get; private set; } = new();
    public List<Playlist> Playlists { get; private set; } = new();

    public void Load()
    {
        try
        {
            if (File.Exists(FilePath))
                Tracks = JsonSerializer.Deserialize<List<Track>>(File.ReadAllText(FilePath)) ?? new();
        }
        catch { Tracks = new(); }
        try
        {
            if (File.Exists(PlaylistPath))
                Playlists = JsonSerializer.Deserialize<List<Playlist>>(File.ReadAllText(PlaylistPath)) ?? new();
        }
        catch { Playlists = new(); }

        bool dirty = false;
        foreach (var t in Tracks.Where(t => t.Added == default))
        {
            try { t.Added = File.GetCreationTimeUtc(t.Path); } catch { }
            if (t.Added.Year < 1980) t.Added = DateTime.UtcNow;
            dirty = true;
        }
        if (dirty) Save();
    }

    public void Save()
    {
        Atomic(FilePath, JsonSerializer.Serialize(Tracks, Json));
        Atomic(PlaylistPath, JsonSerializer.Serialize(Playlists, Json));
    }

    static void Atomic(string path, string content)
    {
        var tmp = path + ".tmp";
        File.WriteAllText(tmp, content);
        File.Move(tmp, path, true);
    }

    public void Export(string path) => File.WriteAllText(path, JsonSerializer.Serialize(Tracks, new JsonSerializerOptions { WriteIndented = true }));

    public int Import(string path)
    {
        var imported = JsonSerializer.Deserialize<List<Track>>(File.ReadAllText(path)) ?? new();
        foreach (var t in imported.Where(t => t.Added == default)) t.Added = DateTime.UtcNow;
        return Merge(imported.Where(t => !string.IsNullOrEmpty(t.Path)));
    }

    int Merge(IEnumerable<Track> items)
    {
        var known = new HashSet<string>(Tracks.Select(t => t.Path), StringComparer.OrdinalIgnoreCase);
        int added = 0;
        foreach (var t in items)
            if (known.Add(t.Path)) { Tracks.Add(t); added++; }
        Sort();
        return added;
    }

    public void Sort() => Tracks = Tracks
        .OrderBy(t => t.GroupArtist, StringComparer.CurrentCultureIgnoreCase)
        .ThenBy(t => t.Album, StringComparer.CurrentCultureIgnoreCase)
        .ThenBy(t => t.Number)
        .ThenBy(t => t.Title, StringComparer.CurrentCultureIgnoreCase)
        .ToList();

    public void RemoveTracks(ICollection<Track> remove)
    {
        var paths = new HashSet<string>(remove.Select(t => t.Path), StringComparer.OrdinalIgnoreCase);
        Tracks.RemoveAll(t => paths.Contains(t.Path));
        foreach (var p in Playlists) p.Paths.RemoveAll(paths.Contains);
    }

    public void Clear()
    {
        Tracks.Clear();
        foreach (var p in Playlists) p.Paths.Clear();
    }

    public static IEnumerable<string> EnumerateAudio(string folder)
    {
        var options = new EnumerationOptions { RecurseSubdirectories = true, IgnoreInaccessible = true, AttributesToSkip = FileAttributes.Hidden | FileAttributes.System };
        return Directory.EnumerateFiles(folder, "*", options).Where(f => AudioExtensions.Contains(System.IO.Path.GetExtension(f)));
    }

    public Task<int> AddAsync(IEnumerable<string> files, IProgress<int>? progress = null) => Task.Run(() =>
    {
        var known = new HashSet<string>(Tracks.Select(t => t.Path), StringComparer.OrdinalIgnoreCase);
        int n = 0;
        // Tag reading is I/O bound; a small degree of parallelism keeps big folders quick without hogging CPU.
        var bag = new System.Collections.Concurrent.ConcurrentBag<Track>();
        Parallel.ForEach(files.Where(f => !known.Contains(f)), new ParallelOptions { MaxDegreeOfParallelism = 4 }, f =>
        {
            bag.Add(ReadTrack(f));
            progress?.Report(Interlocked.Increment(ref n));
        });
        return Merge(bag);
    });

    public static Track ReadTrack(string path)
    {
        var track = new Track
        {
            Path = path,
            Title = System.IO.Path.GetFileNameWithoutExtension(path),
            Format = System.IO.Path.GetExtension(path).TrimStart('.').ToUpperInvariant(),
            Added = DateTime.UtcNow
        };
        try { track.Size = new FileInfo(path).Length; } catch { }
        try
        {
            using var f = TagLib.File.Create(path, TagLib.ReadStyle.Average);
            var tag = f.Tag;
            if (!string.IsNullOrWhiteSpace(tag.Title)) track.Title = tag.Title;
            track.Artist = tag.FirstPerformer ?? "";
            track.AlbumArtist = tag.FirstAlbumArtist ?? "";
            track.Album = tag.Album ?? "";
            track.Genre = tag.FirstGenre ?? "";
            track.Number = tag.Track;
            track.DurationMs = (long)f.Properties.Duration.TotalMilliseconds;
            var p = f.Properties;
            track.Bitrate = p.AudioBitrate;
            track.SampleRate = p.AudioSampleRate;
            track.BitDepth = p.BitsPerSample;
            var parts = new List<string>();
            if (p.AudioBitrate > 0) parts.Add($"{p.AudioBitrate} kbps");
            if (p.AudioSampleRate > 0) parts.Add($"{p.AudioSampleRate / 1000.0:0.#} kHz");
            if (p.BitsPerSample > 0) parts.Add($"{p.BitsPerSample}-bit");
            track.Quality = string.Join(" · ", parts);
        }
        catch { /* unreadable tags: VLC can usually still play the file */ }
        return track;
    }

    public static byte[]? ReadArt(string path)
    {
        try
        {
            using var f = TagLib.File.Create(path, TagLib.ReadStyle.Average);
            var pic = f.Tag.Pictures.FirstOrDefault();
            if (pic != null) return pic.Data.Data;
        }
        catch { }
        var dir = System.IO.Path.GetDirectoryName(path);
        if (dir != null)
        {
            foreach (var name in new[] { "cover", "folder", "front", "album", "artwork" })
                foreach (var ext in new[] { ".jpg", ".jpeg", ".png" })
                {
                    var candidate = System.IO.Path.Combine(dir, name + ext);
                    if (File.Exists(candidate)) return File.ReadAllBytes(candidate);
                }
        }
        return null;
    }
}
