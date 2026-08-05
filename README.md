# Aquarium Screensaver

[![License: MIT](https://img.shields.io/badge/License-MIT-5fc2ff.svg)](LICENSE)

![Animated reef aquarium — hand-drawn SVG fish over a dark ocean with coral corners](docs/screenshot.png)

A marine-aquarium **idle screensaver, three ways from one scene engine**: a
self-contained React component, a zero-dependency single-file browser demo, and
a native **Windows 11 `.scr`**. Eight hand-drawn SVG fish species (butterflyfish,
copperband, emperor angelfish, regal tang, clownfish, yellow tang, a blue whale,
and reef sharks) swim across a dark reef with coral corners, rising bubbles, and
a slowly pulsing medallion watermark. Every activation reshuffles the cast.

📖 **[User Guide](USERGUIDE.md)** — full instructions for all three flavors
(also available as a [printable .docx](Aquarium_UserGuide.docx)).

**Instant preview:** open [`demo.html`](demo.html) — a self-contained,
zero-dependency vanilla-JS port with the watermark embedded. Double-click it, or
use the hosted demo:
**[React demo](https://mattrogers587-source.github.io/aquarium-screensaver/)** ·
**[single-file demo](https://mattrogers587-source.github.io/aquarium-screensaver/demo.html)**
(published by the included workflow on every push, once GitHub Pages is enabled:
Settings → Pages → Source: *GitHub Actions*).

**Run the React demo:**

```bash
npm install
npm run dev
```

Then click **Dive In**, press **↑ ↑ ↑** quickly, or leave the page alone for
30 seconds (demo timing — the component defaults to 5 minutes).

## Using it in your app

Copy three files from `src/` into your project — `Aquarium.tsx`,
`aquarium.css`, and `assets/watermark.png` (or swap in your own logo) — then
render it once near your app root:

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

That's it — the component manages its own idle timer, activation, and
dismissal. No dependencies beyond React.

**Configuration** (all optional):

```ts
import { notifyAquariumSettingsChanged, openAquarium } from './Aquarium';

localStorage.setItem('aquarium-idle-ms', '60000');  // 1-minute idle
localStorage.setItem('aquarium-disabled', '1');     // turn it off
notifyAquariumSettingsChanged();                    // apply without remounting

openAquarium();                                     // launch on demand
```

## How it works

- **Scene builder** — each activation seeds a tiny deterministic PRNG
  (mulberry32) that casts 9–12 reef fish (weighted species pool), a 55% chance
  of a whale, and 0–2 sharks, each with random depth, size (72–162px small,
  up to 400px whale), direction, speed (22–90s traverse), and a negative
  animation delay so the scene starts mid-swim.
- **Fish** — every species is a hand-drawn inline SVG with real field marks:
  the copperband's false eye spot, the emperor's diagonal stripe pattern, the
  regal tang's palette, the whale's ventral grooves, the shark's gill slits.
  Right-to-left swimmers are the same SVG mirrored with `scaleX(-1)`.
- **Motion is pure CSS** — fish traverse via `translateX` keyframes, bubbles
  rise with per-bubble drift variables, the watermark pulses opacity 5%→45%
  over 18s. No canvas, no rAF loop; the GPU composites everything.
- **Triggers** — idle timeout (any of mousemove / mousedown / keydown / scroll /
  wheel / touch resets it; hidden tabs pause it), the ↑↑↑ arrow shortcut
  (3 presses within 1.5s), or a programmatic `openAquarium()` call. Any input
  dismisses it, with a 600ms grace period so the launching click doesn't.

## Installing it as a real Windows 11 screensaver

`windows-screensaver/` builds **`Aquarium.scr`** — the same scene running
fullscreen on every monitor inside a WebView2 host. No installer and no
runtime downloads: Windows 11 ships both prerequisites (the WebView2 runtime
and .NET Framework 4.8) in the box.

```bash
cd windows-screensaver
dotnet build -c Release
```

Then copy the contents of `bin/Release/net48/` (the `.scr` plus the WebView2
DLLs next to it — they must stay together) to a permanent folder, right-click
`Aquarium.scr` → **Install**, and set the wait time in the dialog that opens.
See the [User Guide](USERGUIDE.md) for details, testing, and uninstall.

## Customizing

- **Watermark** — replace `src/assets/watermark.png` (and the data URI in
  `demo.html` / `windows-screensaver/screensaver.html`) with any square image;
  transparent-background PNGs look best over the dark water.
- **Cast** — edit the `smallPool` weights, counts, and whale/shark odds in
  `buildScene()`; add a new species by drawing another `FishSvg` variant.
- **Timing** — idle default and the ↑↑↑ window are constants at the top of
  `Aquarium.tsx`; the watermark pulse and swim speeds live in `aquarium.css`
  and the scene builder.

## License

[MIT](LICENSE)
