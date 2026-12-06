// Lightweight Windows GUI launcher. No Electron, archive extraction or shell.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
[assembly: System.Reflection.AssemblyTitle("Buu Boi Than Ky")]
[assembly: System.Reflection.AssemblyProduct("BBTK Fast Start")]
[assembly: System.Reflection.AssemblyVersion("1.0.0.0")]
internal static class FastLauncher
{
    static void Plain(string path, bool directory)
    {
        FileAttributes a = File.GetAttributes(path);
        if ((a & FileAttributes.ReparsePoint) != 0 ||
            ((a & FileAttributes.Directory) != 0) != directory)
            throw new IOException("Invalid Fast Start path: " + path);
    }
    static FileStream Lock(string root)
    {
        string p = Path.Combine(root, "update.lock");
        for (int i = 0; i < 120; i++)
        {
            if (File.Exists(p) || Directory.Exists(p)) Plain(p, false);
            try { return new FileStream(p, FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None); }
            catch (IOException) { if (i == 119) throw; Thread.Sleep(500); }
        }
        throw new IOException("Update still running");
    }
    [STAThread]
    static int Main()
    {
        try
        {
            string root = Path.GetDirectoryName(Application.ExecutablePath);
            if (String.Equals(root, Path.GetPathRoot(root), StringComparison.OrdinalIgnoreCase))
                throw new IOException("Extract BBTK into its own folder.");
            for (DirectoryInfo d = new DirectoryInfo(root); d != null; d = d.Parent) Plain(d.FullName, true);
            string marker = Path.Combine(root, "BBTK-FAST.txt");
            Plain(marker, false);
            if (File.ReadAllText(marker).Trim() != "BBTK-FAST-1") throw new IOException("Invalid BBTK folder.");
            Process child;
            using (FileStream updateLock = Lock(root))
            {
                string pointer = Path.Combine(root, "current.txt");
                Plain(pointer, false);
                string name = File.ReadAllText(pointer).Trim();
                Match m = Regex.Match(name, @"\Aapp-([1-9][0-9]*)(?:-[a-f0-9]{32})?\z");
                int build;
                if (!m.Success || !Int32.TryParse(m.Groups[1].Value, out build) || build < 1 || build > 2100000000)
                    throw new IOException("Invalid version pointer.");
                string dir = Path.Combine(root, name);
                Plain(dir, true);
                string meta = Path.Combine(dir, "BBTK-FAST-APP.json"), exe = Path.Combine(dir, "BBTK.exe");
                Plain(meta, false); Plain(exe, false);
                Plain(Path.Combine(dir, "resources"), true);
                Plain(Path.Combine(dir, "resources", "app.asar"), false);
                Dictionary<string, object> info = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(File.ReadAllText(meta));
                if ((string)info["format"] != "BBTK-FAST-1" || Convert.ToInt64(info["build"]) != build ||
                    !Regex.IsMatch((string)info["commit"], @"\A[a-f0-9]{40}\z"))
                    throw new IOException("Invalid version identity.");
                ProcessStartInfo start = new ProcessStartInfo(exe);
                start.WorkingDirectory = dir;
                start.UseShellExecute = false;
                start.EnvironmentVariables.Remove("PORTABLE_EXECUTABLE_FILE");
                start.EnvironmentVariables.Remove("PORTABLE_EXECUTABLE_DIR");
                start.EnvironmentVariables.Remove("PORTABLE_EXECUTABLE_APP_FILENAME");
                child = Process.Start(start);
                if (child == null) throw new IOException("Could not start BBTK.");
            }
            // Release update.lock before waiting, so the game can apply updates.
            using (child) { child.WaitForExit(); return child.ExitCode; }
        }
        catch (Exception e)
        {
            MessageBox.Show("Khong mo duoc BBTK. Hay giai nen toan bo thu muc va thu lai.\n\n" + e.Message,
                            "BBTK Fast Start", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }
}
