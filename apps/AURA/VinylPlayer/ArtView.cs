using System.Security.Cryptography;
using System.Text;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Media;
using Avalonia.Media.Imaging;

namespace VinylPlayer;

// Cover art is cached as small PNG thumbnails on disk and decoded on demand, so large libraries stay light on memory.
public static class ArtCache
{
    static readonly string Dir = Directory.CreateDirectory(Path.Combine(Library.DataDir, "art")).FullName;
    static readonly SemaphoreSlim Gate = new(2);

    static string Hash(string key) => Convert.ToHexString(SHA1.HashData(Encoding.UTF8.GetBytes(key)))[..20];

    public static Task<Bitmap?> LoadAsync(string key, string path, int width) => Task.Run(async () =>
    {
        var h = Hash(key);
        var thumb = Path.Combine(Dir, h + ".png");
        var none = Path.Combine(Dir, h + ".none");
        if (File.Exists(none)) return null;
        if (!File.Exists(thumb))
        {
            if (!File.Exists(path)) return null;
            await Gate.WaitAsync();
            try
            {
                if (!File.Exists(thumb))
                {
                    var data = Library.ReadArt(path);
                    if (data == null) { File.WriteAllBytes(none, Array.Empty<byte>()); return null; }
                    using var ms = new MemoryStream(data);
                    using var bmp = Bitmap.DecodeToWidth(ms, 320);
                    bmp.Save(thumb);
                }
            }
            catch { return null; }
            finally { Gate.Release(); }
        }
        try
        {
            using var fs = File.OpenRead(thumb);
            return Bitmap.DecodeToWidth(fs, width);
        }
        catch { return null; }
    });
}

// Loads art for its DataContext (any IArtSource) only while visible, and frees it when scrolled away.
public sealed class ArtView : Image
{
    int _token;
    bool _attached;

    public ArtView() { Stretch = Stretch.UniformToFill; }

    protected override Type StyleKeyOverride => typeof(Image);

    protected override void OnDataContextChanged(EventArgs e)
    {
        base.OnDataContextChanged(e);
        Load();
    }

    protected override void OnAttachedToVisualTree(VisualTreeAttachmentEventArgs e)
    {
        base.OnAttachedToVisualTree(e);
        _attached = true;
        Load();
    }

    protected override void OnDetachedFromVisualTree(VisualTreeAttachmentEventArgs e)
    {
        base.OnDetachedFromVisualTree(e);
        _attached = false;
        _token++;
        Source = null;
    }

    void Load()
    {
        int token = ++_token;
        Source = null;
        if (!_attached || DataContext is not IArtSource art || string.IsNullOrEmpty(art.ArtPath)) return;
        int width = (int)Math.Max(64, (double.IsNaN(Width) ? 160 : Width) * 2);
        _ = Run(art.ArtKey, art.ArtPath, width, token);
    }

    async Task Run(string key, string path, int width, int token)
    {
        var bmp = await ArtCache.LoadAsync(key, path, width);
        if (token == _token) Source = bmp; else bmp?.Dispose();
    }
}
