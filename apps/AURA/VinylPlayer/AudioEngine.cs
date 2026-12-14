using LibVLCSharp.Shared;

namespace VinylPlayer;

public sealed class AudioEngine : IDisposable
{
    public LibVLC Vlc { get; }
    public MediaPlayer Player { get; }
    Equalizer? _eq;
    Media? _current;
    IDisposable? _currentInput;

    public static readonly string[] BandLabels = { "31", "62", "125", "250", "500", "1k", "2k", "4k", "8k", "16k" };

    public event Action? Ended;
    public event Action<long>? TimeChanged;
    public event Action<long>? LengthChanged;
    public event Action? StateChanged;
    public event Action<string>? Error;

    public AudioEngine()
    {
        InitNative();
        // Audio-only, minimal footprint; soxr gives high quality resampling.
        Vlc = new LibVLC(
            "--no-video", "--no-osd", "--no-snapshot-preview", "--no-stats", "--no-spu", "--no-sub-autodetect-file",
            "--audio-resampler=soxr", "--file-caching=1500", "--network-caching=3000", "--audio-time-stretch",
            "--no-video-title-show");
        Player = new MediaPlayer(Vlc);
        Player.TimeChanged += (_, e) => TimeChanged?.Invoke(e.Time);
        Player.LengthChanged += (_, e) => LengthChanged?.Invoke(e.Length);
        Player.EndReached += (_, _) => Ended?.Invoke();
        Player.EncounteredError += (_, _) => Error?.Invoke("Unable to play this file.");
        Player.Playing += (_, _) => StateChanged?.Invoke();
        Player.Paused += (_, _) => StateChanged?.Invoke();
        Player.Stopped += (_, _) => StateChanged?.Invoke();
    }

    // Managed SetEnvironmentVariable does not reach the native environment on Unix, so call libc directly.
    [System.Runtime.InteropServices.DllImport("libc")]
    static extern int setenv(string name, string value, int overwrite);

    static void InitNative()
    {
        if (OperatingSystem.IsMacOS())
        {
            // Native libvlc shipped inside the app bundle (matches the process architecture).
            var bundled = Path.Combine(AppContext.BaseDirectory, "vlc");
            if (Directory.Exists(Path.Combine(bundled, "lib")))
            {
                setenv("VLC_PLUGIN_PATH", Path.Combine(bundled, "plugins"), 1);
                Core.Initialize(Path.Combine(bundled, "lib"));
                return;
            }
            // Prefer a native (Apple Silicon capable) VLC install when present; otherwise use the bundled libvlc.
            const string vlcLib = "/Applications/VLC.app/Contents/MacOS/lib";
            if (Directory.Exists(vlcLib) && !string.Equals(System.Runtime.InteropServices.RuntimeInformation.ProcessArchitecture.ToString(), "X64", StringComparison.Ordinal))
            {
                setenv("VLC_PLUGIN_PATH", "/Applications/VLC.app/Contents/MacOS/plugins", 1);
                Core.Initialize(vlcLib);
                return;
            }
        }
        Core.Initialize();
    }

    public bool IsPlaying => Player.IsPlaying;
    public long Length => Player.Length;
    public long Time { get => Player.Time; set => Player.Time = value; }
    public float Position { get => Player.Position; set => Player.Position = value; }
    public bool IsSeekable => Player.IsSeekable;

    // 0..200 — LibVLC amplifies in software above 100 for quiet recordings.
    public int Volume { get => Player.Volume; set => Player.Volume = Math.Clamp(value, 0, 200); }

    public void Open(string path, params string[] options)
    {
        var extension = System.IO.Path.GetExtension(path);
        if (extension.Equals(".dsf", StringComparison.OrdinalIgnoreCase) ||
            extension.Equals(".dff", StringComparison.OrdinalIgnoreCase))
        {
            DsdPlaybackInput? input = null;
            try
            {
                input = new DsdPlaybackInput(path);
                var dsdMedia = new Media(Vlc, input.MediaInput, options);
                PlayMedia(dsdMedia, input);
            }
            catch (Exception ex)
            {
                input?.Dispose();
                Player.Stop();
                Error?.Invoke($"Unable to decode this DSD file: {ex.Message}");
            }
            return;
        }

        var media = new Media(Vlc, path, FromType.FromPath, options);
        PlayMedia(media);
    }

    public void OpenStream(string url, string? recordTo = null)
    {
        var media = new Media(Vlc, url, FromType.FromLocation);
        if (recordTo != null)
            media.AddOption($":sout=#duplicate{{dst=display,dst=std{{access=file,mux=raw,dst='{recordTo.Replace("'", "")}'}}}}");
        PlayMedia(media);
    }

    void PlayMedia(Media media, IDisposable? input = null)
    {
        var old = _current;
        var oldInput = _currentInput;
        _current = media;
        _currentInput = input;
        Player.Play(media);
        old?.Dispose();
        oldInput?.Dispose();
    }

    public void Pause() => Player.SetPause(true);
    public void Resume() { if (Player.State == VLCState.Paused) Player.SetPause(false); else Player.Play(); }
    public void Stop() => Player.Stop();
    public bool IsPaused => Player.State == VLCState.Paused;
    public bool HasMedia => _current != null;

    public Task<IReadOnlyList<(string Id, string Name)>> GetOutputDevices() => Task.Run<IReadOnlyList<(string, string)>>(() =>
        Player.AudioOutputDeviceEnum.Select(d => (d.DeviceIdentifier ?? "", d.Description ?? "Default")).ToList());

    public void SetOutputDevice(string id) => Player.SetOutputDevice(id);

    public void SetEqualizer(bool enabled, float preamp, float[] bands)
    {
        // LibVLCSharp cannot pass a null equalizer, so "off" is a flat curve; never created until first needed.
        if (!enabled && _eq == null) return;
        if (!enabled) { preamp = 0; bands = new float[10]; }
        _eq?.Dispose();
        _eq = new Equalizer();
        _eq.SetPreamp(preamp);
        for (uint i = 0; i < bands.Length && i < _eq.BandCount; i++) _eq.SetAmp(bands[i], i);
        Player.SetEqualizer(_eq);
    }

    public static (string Name, float Preamp, float[] Bands)[] Presets { get; } =
    {
        ("Flat", 0, new float[] { 0, 0, 0, 0, 0, 0, 0, 0, 0, 0 }),
        ("Bass Boost", -3, new float[] { 6, 5, 4, 2, 0, 0, 0, 0, 0, 0 }),
        ("Treble Boost", -3, new float[] { 0, 0, 0, 0, 0, 1, 3, 5, 6, 6 }),
        ("Vocal", -2, new float[] { -2, -1, 0, 2, 4, 4, 3, 1, 0, -1 }),
        ("Loudness", -4, new float[] { 5, 4, 1, 0, -1, -1, 0, 2, 4, 5 }),
        ("Rock", -3, new float[] { 4, 3, 1, -1, -2, 0, 2, 3, 4, 4 }),
        ("Jazz", -2, new float[] { 3, 2, 1, 2, -2, -2, 0, 1, 2, 3 }),
        ("Classical", -2, new float[] { 3, 2, 0, 0, 0, 0, -1, -2, -2, -3 }),
    };

    // Vinyl surface noise runs on separate looping players alongside the music (negligible CPU).
    readonly Dictionary<string, (MediaPlayer Player, Media Media)> _beds = new();

    public void SetNoiseBed(string key, string wavPath, int volume)
    {
        volume = Math.Clamp(volume, 0, 100);
        if (volume == 0)
        {
            if (_beds.TryGetValue(key, out var off)) off.Player.Stop();
            return;
        }
        if (!_beds.TryGetValue(key, out var bed))
        {
            var p = new MediaPlayer(Vlc);
            var m = new Media(Vlc, wavPath, FromType.FromPath, ":input-repeat=65535");
            bed = (p, m);
            _beds[key] = bed;
        }
        if (!bed.Player.IsPlaying) bed.Player.Play(bed.Media);
        bed.Player.Volume = volume;
    }

    public void StopNoise() { foreach (var b in _beds.Values) b.Player.Stop(); }

    public void Dispose()
    {
        foreach (var b in _beds.Values) { b.Player.Dispose(); b.Media.Dispose(); }
        Player.Dispose();
        _eq?.Dispose();
        _current?.Dispose();
        _currentInput?.Dispose();
        Vlc.Dispose();
    }
}
