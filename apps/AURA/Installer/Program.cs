using System.Diagnostics;
using System.IO.Compression;
using System.Runtime.InteropServices;
using Microsoft.Win32;

const string AppName = "AURA";
const string Version = "2.2.0";
const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\AURA";

bool silent = args.Any(a => a.Equals("/S", StringComparison.OrdinalIgnoreCase));
bool uninstall = args.Any(a => a.Equals("/uninstall", StringComparison.OrdinalIgnoreCase));
string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", AppName);
var dArg = args.FirstOrDefault(a => a.StartsWith("/D=", StringComparison.OrdinalIgnoreCase));
if (dArg != null) dir = dArg[3..].Trim('"');

string startMenu = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), AppName + ".lnk");
string desktop = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), AppName + ".lnk");

try
{
    if (uninstall) return Uninstall();
    return Install();
}
catch (Exception ex)
{
    Box($"{AppName} setup failed:\n\n{ex.Message}", Native.MB_ICONERROR);
    return 1;
}

int Install()
{
    if (!silent && Box($"Install {AppName} {Version}?\n\nLocation:\n{dir}", Native.MB_OKCANCEL | Native.MB_ICONQUESTION) != Native.IDOK) return 2;

    StopRunning();
    if (Directory.Exists(dir)) Directory.Delete(dir, true);
    Directory.CreateDirectory(dir);

    // Payload zip is appended to this exe, followed by its 8-byte little-endian length.
    var tmpZip = Path.Combine(Path.GetTempPath(), "aura-payload-" + Guid.NewGuid().ToString("N") + ".zip");
    try
    {
        using (var self = new FileStream(Environment.ProcessPath!, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
        {
            var lenBuf = new byte[8];
            self.Seek(-8, SeekOrigin.End);
            self.ReadExactly(lenBuf);
            long len = BitConverter.ToInt64(lenBuf);
            if (len <= 0 || len > self.Length - 8) throw new InvalidOperationException("Installer payload missing.");
            self.Seek(-8 - len, SeekOrigin.End);
            using var o = File.Create(tmpZip);
            var buf = new byte[1 << 20];
            long left = len;
            while (left > 0)
            {
                int n = self.Read(buf, 0, (int)Math.Min(buf.Length, left));
                if (n <= 0) throw new EndOfStreamException();
                o.Write(buf, 0, n);
                left -= n;
            }
        }
        using var zip = ZipFile.OpenRead(tmpZip);
        var root = Path.GetFullPath(dir) + Path.DirectorySeparatorChar;
        foreach (var e in zip.Entries)
        {
            var target = Path.GetFullPath(Path.Combine(dir, e.FullName));
            if (!target.StartsWith(root, StringComparison.OrdinalIgnoreCase)) continue;
            if (e.FullName.EndsWith('/')) { Directory.CreateDirectory(target); continue; }
            Directory.CreateDirectory(Path.GetDirectoryName(target)!);
            e.ExtractToFile(target, true);
        }
    }
    finally { try { File.Delete(tmpZip); } catch { } }

    // The uninstaller is a payload-free copy of this exe.
    var setupCopy = Path.Combine(dir, "AURA-Setup.exe");
    CopyStub(Environment.ProcessPath!, setupCopy);

    var exe = Path.Combine(dir, "AURA.exe");
    Shortcut(startMenu, exe, dir);
    bool desk = silent || Box("Create a desktop shortcut?", Native.MB_YESNO | Native.MB_ICONQUESTION) == Native.IDYES;
    if (desk) Shortcut(desktop, exe, dir);

    using (var k = Registry.CurrentUser.CreateSubKey(UninstallKey))
    {
        k.SetValue("DisplayName", AppName);
        k.SetValue("DisplayVersion", Version);
        k.SetValue("Publisher", AppName);
        k.SetValue("DisplayIcon", exe);
        k.SetValue("InstallLocation", dir);
        k.SetValue("UninstallString", $"\"{setupCopy}\" /uninstall");
        k.SetValue("NoModify", 1, RegistryValueKind.DWord);
        k.SetValue("NoRepair", 1, RegistryValueKind.DWord);
    }

    if (!silent && Box($"{AppName} was installed.\n\nLaunch it now?", Native.MB_YESNO | Native.MB_ICONINFORMATION) == Native.IDYES)
        Process.Start(new ProcessStartInfo(exe) { UseShellExecute = true, WorkingDirectory = dir });
    return 0;
}

int Uninstall()
{
    if (!silent && Box($"Remove {AppName} from this computer?\n\nYour library and settings are kept.", Native.MB_OKCANCEL | Native.MB_ICONQUESTION) != Native.IDOK) return 2;
    if (Registry.CurrentUser.OpenSubKey(UninstallKey)?.GetValue("InstallLocation") is string loc && loc.Length > 0) dir = loc;
    StopRunning();
    foreach (var l in new[] { startMenu, desktop }) try { File.Delete(l); } catch { }
    Registry.CurrentUser.DeleteSubKeyTree(UninstallKey, false);

    // The running uninstaller lives inside the folder, so remove it after this process exits.
    var cmd = $"/c ping 127.0.0.1 -n 3 >nul & rmdir /s /q \"{dir}\"";
    Process.Start(new ProcessStartInfo("cmd.exe", cmd) { CreateNoWindow = true, UseShellExecute = false });
    if (!silent) Box($"{AppName} was removed.", Native.MB_ICONINFORMATION);
    return 0;
}

void CopyStub(string src, string dst)
{
    using var f = new FileStream(src, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
    var lenBuf = new byte[8];
    f.Seek(-8, SeekOrigin.End);
    f.ReadExactly(lenBuf);
    long len = BitConverter.ToInt64(lenBuf);
    long stub = len > 0 && len <= f.Length - 8 ? f.Length - 8 - len : f.Length;
    f.Seek(0, SeekOrigin.Begin);
    using var o = File.Create(dst);
    var buf = new byte[1 << 20];
    while (stub > 0)
    {
        int n = f.Read(buf, 0, (int)Math.Min(buf.Length, stub));
        if (n <= 0) break;
        o.Write(buf, 0, n);
        stub -= n;
    }
}

void StopRunning()
{
    foreach (var p in Process.GetProcessesByName("AURA"))
    {
        try { if (p.MainModule?.FileName?.StartsWith(dir, StringComparison.OrdinalIgnoreCase) == true) { p.Kill(); p.WaitForExit(3000); } } catch { }
    }
}

void Shortcut(string lnk, string target, string workDir)
{
    string q(string s) => s.Replace("'", "''");
    var script = $"$s=(New-Object -ComObject WScript.Shell).CreateShortcut('{q(lnk)}');" +
                 $"$s.TargetPath='{q(target)}';$s.WorkingDirectory='{q(workDir)}';$s.IconLocation='{q(target)}';$s.Save()";
    var psi = new ProcessStartInfo("powershell.exe", $"-NoProfile -NonInteractive -Command \"{script}\"") { CreateNoWindow = true, UseShellExecute = false };
    Process.Start(psi)?.WaitForExit(15000);
}

int Box(string text, uint flags) => Native.MessageBoxW(IntPtr.Zero, text, "AURA Setup", flags);

static class Native
{
    public const uint MB_OKCANCEL = 1, MB_YESNO = 4, MB_ICONERROR = 0x10, MB_ICONQUESTION = 0x20, MB_ICONINFORMATION = 0x40;
    public const int IDOK = 1, IDYES = 6;

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern int MessageBoxW(IntPtr hWnd, string text, string caption, uint type);
}
