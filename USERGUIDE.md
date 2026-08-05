# Aquarium Screensaver — User Guide

A marine-aquarium idle screensaver. After a period of no activity the screen
fades into a dark reef: hand-drawn SVG fish swim across in both directions,
coral silhouettes frame the corners, bubbles rise, and a medallion watermark
slowly pulses in the middle. Every activation reshuffles the cast — species,
sizes, depths, directions, and speeds are re-rolled each time.

There are three ways to use it — this guide covers all of them:

1. [Instant preview in a browser](#instant-preview-in-a-browser) — zero install
2. [In your own React app](#adding-it-to-your-own-react-app) — as an idle screensaver
3. [As a real Windows 11 screensaver](#installing-it-as-a-windows-11-screensaver) — a genuine `.scr`

> Prefer a printable copy? The same guide ships as
> [Aquarium_UserGuide.docx](Aquarium_UserGuide.docx).

## What you need

| Use | Requirements |
|---|---|
| Browser preview (`demo.html`) | Any modern browser. Nothing to install. |
| React component | A React 18+ app. No dependencies beyond React. |
| Windows screensaver | Windows 11 (or Windows 10 with the WebView2 runtime — preinstalled on both). Nothing extra to **run** it. |
| Building from source | .NET SDK (Windows screensaver), Node.js 20+ (web demo). Build-time only. |

## Instant preview in a browser

1. Double-click **`demo.html`** in the repository root. It is fully
   self-contained — even the watermark image is embedded — no build, no server,
   no internet connection needed.
2. Click **Dive In**, press **↑ ↑ ↑** quickly, or leave the page untouched for
   30 seconds.
3. Move the mouse or press any key to dismiss it, just like a real screensaver.

## Controls at a glance

While the page or app is idle:

| Trigger | Effect |
|---|---|
| **↑ ↑ ↑** within 1.5 s | Starts the screensaver immediately |
| Idle timeout | Starts automatically (30 s in the demos, 5 min default in the React component) |
| **Dive In** button | Starts on demand (demo pages only) |

While the screensaver is running:

| Input | Effect |
|---|---|
| Mouse movement, click, any key, scroll | Dismisses it (a brief grace period protects against the launching click itself) |
| Switching away from the tab | Pauses the idle timer until you return |

## Running the React demo

```bash
npm install
npm run dev
```

Then open the printed local URL (typically `http://localhost:5173`). The demo
sets a 30-second idle timeout so the screensaver triggers quickly while you
explore.

## Adding it to your own React app

Copy three files from `src/` into your project — `Aquarium.tsx` (the
screensaver), `aquarium.css` (its styles, imported by the component), and
`assets/watermark.png` (the center medallion — swap in your own square image) —
then render it once near your app root:

```tsx
import Aquarium from './Aquarium';

function App() {
    return (
        <>
            <Aquarium />
            {/* ...the rest of your app... */}
        </>
    );
}
```

The component is fully self-managing: it arms its own idle timer, activates,
and dismisses on input. Configuration is via localStorage so it survives
reloads:

| Setting | Effect |
|---|---|
| `localStorage.setItem('aquarium-idle-ms', '60000')` | Idle delay in ms (min 10 000; default 300 000 = 5 min) |
| `localStorage.setItem('aquarium-disabled', '1')` | Disables the screensaver |
| `notifyAquariumSettingsChanged()` | Applies setting changes without a remount |
| `openAquarium()` | Launches it immediately (menu item, demo button, etc.) |

## Installing it as a Windows 11 screensaver

The `windows-screensaver/` folder builds **`Aquarium.scr`** — a real Windows
screensaver that shows the aquarium fullscreen on every monitor. It needs **no
installer and no runtime downloads**: Windows 11 ships both prerequisites (the
WebView2 runtime and .NET Framework 4.8) in the box.

### Build

```bash
cd windows-screensaver
dotnet build -c Release
```

The output lands in `bin\Release\net48\` — the important files are
`Aquarium.scr`, the three `Microsoft.Web.WebView2` DLLs, and
`WebView2Loader.dll`.

### Install

1. Copy the **contents** of `bin\Release\net48\` to a permanent folder, e.g.
   `%LOCALAPPDATA%\Aquarium\`. The `.scr` and its DLLs must stay together.
2. In File Explorer, right-click `Aquarium.scr` → **Install**.
3. Windows opens **Screen Saver Settings** with Aquarium selected. Set the
   *Wait* time and click OK.

That's the entire installation — the Install command writes a single per-user
registry setting; nothing else on the system is touched.

### Test it

- Double-click `Aquarium.scr` to run it fullscreen immediately (move the mouse
  to exit), or
- Click **Preview** in Screen Saver Settings.

### Notes

- The tiny preview monitor inside the Screen Saver Settings dialog
  intentionally stays black — use the Preview button instead.
- The Settings button reports there are no settings; customization is done by
  editing the source and rebuilding (see [Customizing](#customizing)).
- The screensaver covers every connected monitor; input on any monitor
  dismisses it everywhere.

## Uninstalling

1. Open Screen Saver Settings (Start menu → search "screen saver") and pick a
   different screensaver, or "(None)".
2. Delete the folder you copied the `.scr` and DLLs into.
3. Optional: delete `%LOCALAPPDATA%\AquariumScreensaver` — the small browser
   profile folder the screensaver creates at runtime.

## Customizing

| What | Where |
|---|---|
| Watermark image | Replace `src/assets/watermark.png`; for the standalone/Windows versions, swap the base64 data URI in `demo.html` / `windows-screensaver/screensaver.html`. Square images with transparency look best. |
| Fish cast & odds | `buildScene()` — species pool weights, fish counts, whale probability (55%), shark counts, size/speed/depth ranges. |
| Add a species | Draw a new SVG variant in `FishSvg` (React) or `FISH_SVGS` (vanilla) and add it to the pool. |
| Idle default & ↑↑↑ window | Constants at the top of `Aquarium.tsx` / the script block in `demo.html`. |
| Watermark pulse, swim animation | `aquarium.css` (`aquarium-watermark-pulse`, `aquarium-fish-ltr/rtl` keyframes). |
| Reef corners | The `LeftReef` / `RightReef` SVGs. |

After editing the Windows version, rebuild with `dotnet build -c Release` and
re-copy the output folder.

## Troubleshooting

- **SmartScreen warns when running a downloaded `.scr`** — the executable is
  unsigned. Click *More info* → *Run anyway*, or build from source yourself,
  which avoids the warning entirely.
- **Installed but never starts on its own** — check the *Wait* time in Screen
  Saver Settings; Windows power settings that turn the display off sooner than
  the screensaver wait will win. Corporate group policy can also control or
  block screensavers.
- **Fullscreen shows only black** — the WebView2 runtime is missing or blocked
  (preinstalled on Windows 11). The screensaver still exits normally on input.
- **The `.scr` does nothing after moving it** — the WebView2 DLLs must sit in
  the same folder as the `.scr`. Always copy the folder contents together.
- **The settings-dialog preview box is black** — by design; use the Preview
  button instead.
- **The web screensaver never activates** — check `aquarium-disabled` isn't set
  in localStorage, and note the idle timer pauses while the tab is hidden.

## License

[MIT](LICENSE) — free to use, modify, and redistribute.
