/**
 * @file App.tsx
 * @description Demo page for the Aquarium screensaver. Shows a simple landing
 * screen with instructions; the aquarium activates on idle, on the ↑↑↑ arrow
 * shortcut, or via the launch button. A short idle timeout (30 s) is set here
 * so the demo triggers quickly — the component defaults to 5 minutes.
 */

import Aquarium, { openAquarium, notifyAquariumSettingsChanged } from './Aquarium';

// Demo-friendly idle: 30 s instead of the 5-minute default.
localStorage.setItem('aquarium-idle-ms', '30000');
notifyAquariumSettingsChanged();

export default function App() {
    return (
        <>
            <Aquarium />

            <main className="landing">
                <h1>AQUARIUM</h1>
                <p className="tagline">A marine-aquarium idle screensaver for React.</p>

                <ul className="triggers">
                    <li><span className="key">↑ ↑ ↑</span> press three times within 1.5&nbsp;seconds</li>
                    <li><span className="key">idle</span> leave the page untouched for 30&nbsp;seconds</li>
                    <li><span className="key">any input</span> dismisses it, like a real screensaver</li>
                </ul>

                <button className="launch" onClick={() => setTimeout(openAquarium, 0)}>Dive In</button>
            </main>
        </>
    );
}
