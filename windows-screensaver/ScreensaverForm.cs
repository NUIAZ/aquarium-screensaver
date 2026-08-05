using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Aquarium.Screensaver
{
    /// <summary>
    /// A borderless fullscreen window covering one monitor, hosting the aquarium
    /// page in a WebView2. Any user input — mouse movement past a small threshold,
    /// a click, a key, the wheel — closes the form, which ends the screensaver.
    ///
    /// Once WebView2 has focus it owns all input, so the form's own handlers never
    /// fire; instead a script injected into the page reports input back to the
    /// host via postMessage. The form-level handlers remain as a fallback for the
    /// moments before the page finishes loading.
    /// </summary>
    internal sealed class ScreensaverForm : Form
    {
        private readonly WebView2 _webView = new WebView2();
        private Point? _mouseOrigin;

        public ScreensaverForm(Rectangle screenBounds)
        {
            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.Manual;
            Bounds = screenBounds;
            TopMost = true;
            BackColor = Color.Black;
            ShowInTaskbar = false;
            KeyPreview = true;
            Cursor.Hide();

            _webView.Dock = DockStyle.Fill;
            _webView.DefaultBackgroundColor = Color.Black;
            Controls.Add(_webView);

            // Fallback input handling for the window itself (pre-page-load)
            KeyDown += (_, __) => Close();
            MouseDown += (_, __) => Close();
            MouseMove += (_, e) => OnAnyMouseMove(e.Location);

            Load += async (_, __) => await InitWebViewAsync();
        }

        /// <summary>
        /// Screensavers receive a spurious mousemove the instant they start, so a
        /// real "the user is back" is only declared once the pointer travels a few
        /// pixels from where it was first seen.
        /// </summary>
        private void OnAnyMouseMove(Point location)
        {
            if (_mouseOrigin == null) { _mouseOrigin = location; return; }
            if (Math.Abs(location.X - _mouseOrigin.Value.X) > 4 ||
                Math.Abs(location.Y - _mouseOrigin.Value.Y) > 4)
            {
                Close();
            }
        }

        private async Task InitWebViewAsync()
        {
            try
            {
                // WebView2 needs a writable profile folder; the .scr itself may live
                // somewhere read-only, so keep the profile under %LOCALAPPDATA%.
                var dataDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "AquariumScreensaver");
                var env = await CoreWebView2Environment.CreateAsync(userDataFolder: dataDir);
                await _webView.EnsureCoreWebView2Async(env);

                var core = _webView.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.IsZoomControlEnabled = false;
                core.Settings.IsStatusBarEnabled = false;

                // The page reports any input back to the host — same mousemove
                // threshold as the form-level fallback above.
                await core.AddScriptToExecuteOnDocumentCreatedAsync(@"
                    (() => {
                        let origin = null;
                        const exit = () => window.chrome.webview.postMessage('exit');
                        window.addEventListener('mousemove', e => {
                            if (!origin) { origin = { x: e.screenX, y: e.screenY }; return; }
                            if (Math.abs(e.screenX - origin.x) > 4 || Math.abs(e.screenY - origin.y) > 4) exit();
                        });
                        ['mousedown', 'keydown', 'wheel', 'touchstart'].forEach(t =>
                            window.addEventListener(t, exit));
                    })();");
                core.WebMessageReceived += (_, __) => Close();

                core.NavigateToString(LoadEmbeddedHtml());
            }
            catch (Exception)
            {
                // WebView2 runtime missing or failed to start. A silent black screen
                // that still exits on input is the correct screensaver behavior —
                // never pop an error dialog over the desktop.
            }
        }

        private static string LoadEmbeddedHtml()
        {
            var asm = Assembly.GetExecutingAssembly();
            using (var stream = asm.GetManifestResourceStream("Aquarium.Screensaver.screensaver.html"))
            using (var reader = new StreamReader(stream))
            {
                return reader.ReadToEnd();
            }
        }
    }
}
