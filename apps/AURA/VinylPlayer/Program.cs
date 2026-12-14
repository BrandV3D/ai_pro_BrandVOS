using Avalonia;

namespace VinylPlayer;

public static class Program
{
    [STAThread]
    public static int Main(string[] args)
    {
        if (args.Length == 2 && args[0] == "--selftest") return SelfTest(args[1]);
        return BuildAvaloniaApp().StartWithClassicDesktopLifetime(args);
    }

    // Headless check that the audio engine loads and decodes a file: AURA --selftest <file>
    static int SelfTest(string path)
    {
        using var engine = new AudioEngine();
        engine.Open(path);
        Thread.Sleep(2000); var t1 = engine.Time; Thread.Sleep(2000);
        Console.WriteLine($"playing={engine.IsPlaying} time={engine.Time}ms t1={t1} state={engine.Player.State} length={engine.Length}ms");
        return engine.IsPlaying && engine.Time > 0 ? 0 : 1;
    }

    public static AppBuilder BuildAvaloniaApp() => AppBuilder.Configure<App>().UsePlatformDetect();
}
