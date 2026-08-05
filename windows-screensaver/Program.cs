using System;
using System.Linq;
using System.Windows.Forms;

namespace Aquarium.Screensaver
{
    /// <summary>
    /// Entry point implementing the Windows screensaver command-line contract:
    ///   /s          — run the screensaver fullscreen (also the default with no args,
    ///                 so double-clicking the .scr is an easy way to test it)
    ///   /c          — show the configuration dialog (we have no settings)
    ///   /p &lt;hwnd&gt;   — render a preview into the tiny monitor in the Screen Saver
    ///                 Settings dialog; hosting WebView2 in that child window isn't
    ///                 worth the complexity, so the preview box just stays black.
    /// </summary>
    internal static class Program
    {
        [STAThread]
        private static void Main(string[] args)
        {
            // Windows may pass "/s", "/S", or "/c:1234567" — normalize before matching.
            var mode = args.Length > 0 ? args[0].Trim().ToLowerInvariant() : "/s";

            if (mode.StartsWith("/p")) return;

            if (mode.StartsWith("/c"))
            {
                MessageBox.Show(
                    "Aquarium has no settings.\n\n" +
                    "To change the fish cast, reef, or watermark, edit screensaver.html " +
                    "in the source repo and rebuild.",
                    "Aquarium", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            // One fullscreen window per monitor, all running the same aquarium.
            var forms = Screen.AllScreens.Select(s => (Form)new ScreensaverForm(s.Bounds)).ToArray();
            foreach (var form in forms) form.Show();
            Application.Run(new ExitOnAnyCloseContext(forms));
        }
    }

    /// <summary>
    /// Ends the whole process the moment any per-monitor window closes —
    /// input on one screen dismisses the screensaver everywhere.
    /// </summary>
    internal sealed class ExitOnAnyCloseContext : ApplicationContext
    {
        public ExitOnAnyCloseContext(Form[] forms)
        {
            foreach (var form in forms) form.FormClosed += (_, __) => ExitThread();
        }
    }
}
