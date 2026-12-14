namespace VinylPlayer;

// Generates short loopable 16-bit mono WAV beds for the vinyl effects.
public static class NoiseGen
{
    const int Rate = 44100;

    public static string Ensure(string kind)
    {
        var path = Path.Combine(Library.DataDir, $"fx-{kind}.wav");
        if (File.Exists(path)) return path;
        var rng = new Random(kind.GetHashCode() & 0x7fffffff ^ 1234);
        int n = Rate * 6;
        var samples = new short[n];
        if (kind == "crackle")
        {
            for (int i = 0; i < n; i++)
            {
                if (rng.NextDouble() < 0.0012)
                {
                    double amp = Math.Pow(rng.NextDouble(), 2.5) * 0.9 + 0.05;
                    int len = rng.Next(8, 90);
                    double sign = rng.Next(2) == 0 ? 1 : -1;
                    for (int k = 0; k < len && i + k < n; k++)
                        samples[i + k] = (short)Math.Clamp(samples[i + k] + sign * amp * Math.Exp(-k / (len / 4.0)) * (rng.NextDouble() * 0.6 + 0.4) * 30000, -32768, 32767);
                }
            }
        }
        else
        {
            // Filtered hiss plus a faint 60 Hz hum; the length is a whole number of hum cycles so the loop is seamless.
            double lp = 0;
            for (int i = 0; i < n; i++)
            {
                lp += 0.35 * ((rng.NextDouble() * 2 - 1) - lp);
                double hum = Math.Sin(2 * Math.PI * 60 * i / Rate) * 0.25;
                samples[i] = (short)((lp * 0.75 + hum) * 12000);
            }
        }
        WriteWav(path, samples);
        return path;
    }

    static void WriteWav(string path, short[] samples)
    {
        using var w = new BinaryWriter(File.Create(path));
        int bytes = samples.Length * 2;
        w.Write("RIFF"u8.ToArray()); w.Write(36 + bytes); w.Write("WAVEfmt "u8.ToArray());
        w.Write(16); w.Write((short)1); w.Write((short)1); w.Write(Rate); w.Write(Rate * 2); w.Write((short)2); w.Write((short)16);
        w.Write("data"u8.ToArray()); w.Write(bytes);
        foreach (var s in samples) w.Write(s);
    }
}
