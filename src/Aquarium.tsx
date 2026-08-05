/**
 * @file Aquarium.tsx
 * @description Marine-aquarium idle screensaver. After a period of no user
 * activity (default 5 minutes) the page fades into a dark reef scene: hand-drawn
 * SVG fish swim across in both directions, coral silhouettes frame the bottom
 * corners, bubbles rise, and a medallion watermark slowly pulses in the middle.
 * Any input dismisses it. Press ↑↑↑ within 1.5s to summon it instantly.
 *
 * Self-contained: render <Aquarium /> once near your app root and it manages
 * its own idle timer, activation, and dismissal. Configurable via localStorage
 * ('aquarium-idle-ms', 'aquarium-disabled') — call notifyAquariumSettingsChanged()
 * after changing them, or openAquarium() to launch it on demand.
 *
 * Every activation reshuffles the cast: a seeded PRNG decides the species mix,
 * sizes, depths, directions, and speeds, so no two showings are identical.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import watermark from './assets/watermark.png';
import './aquarium.css';

const DEFAULT_IDLE_MS = 5 * 60 * 1000;
const MIN_IDLE_MS = 10_000;
const ARROW_SEQUENCE_TIMEOUT = 1500;

export function readAquariumIdleMs(): number {
    const raw = localStorage.getItem('aquarium-idle-ms');
    const n = raw ? parseInt(raw, 10) : NaN;
    return Number.isFinite(n) && n >= MIN_IDLE_MS ? n : DEFAULT_IDLE_MS;
}

export function readAquariumEnabled(): boolean {
    return localStorage.getItem('aquarium-disabled') !== '1';
}

/** Call after changing the localStorage settings so a mounted Aquarium re-reads them. */
export function notifyAquariumSettingsChanged() {
    window.dispatchEvent(new CustomEvent('aquarium-settings-changed'));
}

/** Launch the aquarium immediately (e.g. from a demo button or menu item). */
export function openAquarium() {
    window.dispatchEvent(new CustomEvent('aquarium-open'));
}

/* ── Fish species — each with its own full SVG so we can draw realistic markings ── */

type FishSpecies =
    | 'butterflyfish' | 'copperband' | 'emperor' | 'regalTang' | 'clownfish' | 'yellowTang'
    | 'whale' | 'shark';

function FishSvg({ species }: { species: FishSpecies }) {
    if (species === 'butterflyfish') {
        // Bluespot Butterflyfish — yellow, blue back patch, black eye mask, vertical striping
        return (
            <svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%', display: 'block' }}>
                <defs>
                    <radialGradient id="fbBody" cx="55%" cy="50%" r="55%">
                        <stop offset="0%"  stopColor="#ffd83a" />
                        <stop offset="70%" stopColor="#f0c21a" />
                        <stop offset="100%" stopColor="#c79408" />
                    </radialGradient>
                </defs>
                {/* dorsal + anal fins (behind body) */}
                <path d="M 40 18 Q 55 6 85 20 Q 95 26 95 32 L 50 32 Z" fill="#e5a80a" />
                <path d="M 40 62 Q 55 74 85 60 Q 95 54 95 48 L 50 48 Z" fill="#e5a80a" />
                {/* tail */}
                <path d="M 22 40 L 5 22 Q 10 40 5 58 Z" fill="#f0c21a" />
                <path d="M 22 40 L 10 28 Q 14 40 10 52 Z" fill="#e5a80a" opacity="0.85" />
                {/* body */}
                <path d="M 25 40 Q 35 16 70 18 Q 98 22 105 40 Q 98 58 70 62 Q 35 64 25 40 Z" fill="url(#fbBody)" />
                {/* vertical stripes */}
                <g stroke="#c79408" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.55">
                    <path d="M 45 24 Q 46 40 45 56" />
                    <path d="M 55 22 Q 56 40 55 58" />
                    <path d="M 65 21 Q 66 40 65 59" />
                    <path d="M 75 22 Q 76 40 75 58" />
                    <path d="M 85 25 Q 86 40 85 55" />
                </g>
                {/* blue back patch */}
                <ellipse cx="68" cy="28" rx="12" ry="4" fill="#2e86d9" opacity="0.9" />
                <ellipse cx="68" cy="28" rx="8" ry="2.2" fill="#58a8f0" opacity="0.8" />
                {/* pectoral fin */}
                <path d="M 60 40 Q 72 54 62 55 Z" fill="#e5a80a" opacity="0.7" />
                {/* black eye mask stripe */}
                <path d="M 90 28 Q 93 40 90 52" stroke="#0e0e0e" strokeWidth="4" fill="none" strokeLinecap="round" />
                {/* eye */}
                <circle cx="92" cy="38" r="2.6" fill="#fff" />
                <circle cx="92.8" cy="38" r="1.6" fill="#111" />
                <circle cx="92.3" cy="37.4" r="0.5" fill="#fff" />
                {/* mouth */}
                <path d="M 103 40 L 108 39 M 103 40 L 108 41" stroke="#8a5f06" strokeWidth="1.2" strokeLinecap="round" />
                {/* fin trailing black edge */}
                <path d="M 50 32 Q 55 29 82 29" stroke="#0e0e0e" strokeWidth="1.2" fill="none" opacity="0.7" />
                <path d="M 50 48 Q 55 51 82 51" stroke="#0e0e0e" strokeWidth="1.2" fill="none" opacity="0.7" />
            </svg>
        );
    }
    if (species === 'copperband') {
        // Copperband Butterflyfish — white body with yellow/orange vertical bands, long snout
        return (
            <svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%', display: 'block' }}>
                {/* dorsal + anal fins */}
                <path d="M 35 18 Q 55 6 82 18 Q 90 24 90 32 L 45 32 Z" fill="#f5c860" />
                <path d="M 35 62 Q 55 74 82 62 Q 90 56 90 48 L 45 48 Z" fill="#f5c860" />
                {/* tail */}
                <path d="M 20 40 L 4 22 Q 9 40 4 58 Z" fill="#f0e8d2" />
                {/* body */}
                <ellipse cx="60" cy="40" rx="45" ry="24" fill="#fafafa" />
                {/* yellow bands */}
                <rect x="42" y="18" width="6" height="44" fill="#e89a1c" opacity="0.85" rx="2" />
                <rect x="62" y="16" width="6" height="48" fill="#e89a1c" opacity="0.85" rx="2" />
                <rect x="80" y="18" width="6" height="44" fill="#e89a1c" opacity="0.85" rx="2" />
                {/* snout (long) */}
                <path d="M 100 38 L 115 39 L 115 41 L 100 42 Z" fill="#fafafa" />
                {/* eye spot (false eye) near tail */}
                <circle cx="90" cy="24" r="3" fill="#0e0e0e" />
                <circle cx="90.5" cy="23.3" r="1" fill="#fff" opacity="0.5" />
                {/* real eye */}
                <circle cx="98" cy="38" r="2.2" fill="#fff" />
                <circle cx="98.6" cy="38" r="1.3" fill="#111" />
                {/* mouth tip */}
                <path d="M 115 39 L 118 40 L 115 41" stroke="#333" strokeWidth="0.8" fill="none" />
            </svg>
        );
    }
    if (species === 'emperor') {
        // Emperor Angelfish — alternating blue and yellow diagonal stripes, orange face
        return (
            <svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%', display: 'block' }}>
                <defs>
                    <pattern id="emperorStripes" patternUnits="userSpaceOnUse" width="10" height="60" patternTransform="rotate(20)">
                        <rect x="0" y="0" width="5" height="60" fill="#1d69b3" />
                        <rect x="5" y="0" width="5" height="60" fill="#f4c430" />
                    </pattern>
                </defs>
                {/* dorsal + anal */}
                <path d="M 35 18 Q 55 6 82 18 Q 90 24 90 32 L 45 32 Z" fill="#1d69b3" />
                <path d="M 35 62 Q 55 74 82 62 Q 90 56 90 48 L 45 48 Z" fill="#1d69b3" />
                {/* tail */}
                <path d="M 22 40 L 6 22 Q 11 40 6 58 Z" fill="#f4c430" />
                {/* body */}
                <ellipse cx="60" cy="40" rx="45" ry="24" fill="url(#emperorStripes)" />
                {/* orange face mask */}
                <path d="M 82 22 Q 108 22 108 40 Q 108 58 82 58 Q 78 50 80 40 Q 78 30 82 22 Z" fill="#eb8a1a" />
                {/* black mask around eye */}
                <ellipse cx="96" cy="38" rx="9" ry="5" fill="#0e0e0e" />
                <circle cx="98" cy="38" r="2.4" fill="#fff" />
                <circle cx="98.7" cy="38" r="1.4" fill="#111" />
                {/* mouth */}
                <path d="M 108 40 Q 111 41 108 42" stroke="#0e0e0e" strokeWidth="1" fill="none" />
            </svg>
        );
    }
    if (species === 'regalTang') {
        // Regal Tang (Dory) — blue body with black palette pattern, yellow tail
        return (
            <svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%', display: 'block' }}>
                <defs>
                    <radialGradient id="tangBody" cx="50%" cy="40%" r="60%">
                        <stop offset="0%" stopColor="#4aa3df" />
                        <stop offset="70%" stopColor="#1e6fb5" />
                        <stop offset="100%" stopColor="#104973" />
                    </radialGradient>
                </defs>
                {/* dorsal + anal (blue) */}
                <path d="M 35 18 Q 55 4 82 18 Q 90 24 90 32 L 45 32 Z" fill="#1e6fb5" />
                <path d="M 35 62 Q 55 76 82 62 Q 90 56 90 48 L 45 48 Z" fill="#1e6fb5" />
                {/* yellow tail */}
                <path d="M 24 40 L 4 20 L 4 60 Z" fill="#f4c430" />
                <path d="M 24 40 L 10 28 Q 14 40 10 52 Z" fill="#e8a910" />
                {/* body */}
                <ellipse cx="60" cy="40" rx="42" ry="22" fill="url(#tangBody)" />
                {/* black "palette" pattern */}
                <path d="M 48 22 Q 42 32 45 50 Q 55 55 60 50 Q 58 40 62 30 Z" fill="#0a1a2a" opacity="0.85" />
                <path d="M 72 26 Q 82 32 92 30 Q 90 50 80 56 Q 76 40 72 26 Z" fill="#0a1a2a" opacity="0.85" />
                {/* eye */}
                <circle cx="92" cy="36" r="2.8" fill="#fff" />
                <circle cx="92.8" cy="36" r="1.6" fill="#111" />
                {/* mouth */}
                <path d="M 101 41 L 104 41.5" stroke="#222" strokeWidth="1" strokeLinecap="round" />
            </svg>
        );
    }
    if (species === 'clownfish') {
        // Clownfish — orange with white bands edged in black
        return (
            <svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%', display: 'block' }}>
                <defs>
                    <radialGradient id="clownBody" cx="50%" cy="45%" r="55%">
                        <stop offset="0%" stopColor="#ff9a3d" />
                        <stop offset="80%" stopColor="#e8691a" />
                        <stop offset="100%" stopColor="#a8410b" />
                    </radialGradient>
                </defs>
                <path d="M 34 18 Q 54 8 80 18 Q 88 24 88 32 L 45 32 Z" fill="#c95010" />
                <path d="M 34 62 Q 54 72 80 62 Q 88 56 88 48 L 45 48 Z" fill="#c95010" />
                <path d="M 22 40 L 5 20 Q 10 40 5 60 Z" fill="#e8691a" />
                <ellipse cx="58" cy="40" rx="44" ry="22" fill="url(#clownBody)" />
                {/* three white bands edged in black */}
                <path d="M 36 24 Q 34 40 36 56 Q 30 54 28 40 Q 30 26 36 24" fill="#fafafa" />
                <path d="M 36 24 Q 34 40 36 56" stroke="#1a1a1a" strokeWidth="1.5" fill="none" />
                <path d="M 28 40 Q 30 26 36 24" stroke="#1a1a1a" strokeWidth="1.5" fill="none" />
                <path d="M 60 20 Q 58 40 60 60 Q 68 58 70 40 Q 68 22 60 20" fill="#fafafa" />
                <path d="M 60 20 Q 58 40 60 60" stroke="#1a1a1a" strokeWidth="1.5" fill="none" />
                <path d="M 70 40 Q 68 22 60 20" stroke="#1a1a1a" strokeWidth="1.5" fill="none" />
                <path d="M 92 28 Q 96 40 92 52 Q 86 50 84 40 Q 86 30 92 28" fill="#fafafa" />
                <path d="M 92 28 Q 96 40 92 52" stroke="#1a1a1a" strokeWidth="1.5" fill="none" />
                <path d="M 84 40 Q 86 30 92 28" stroke="#1a1a1a" strokeWidth="1.5" fill="none" />
                {/* fin edges */}
                <path d="M 45 32 Q 58 30 80 30" stroke="#1a1a1a" strokeWidth="1.2" fill="none" />
                <path d="M 45 48 Q 58 50 80 50" stroke="#1a1a1a" strokeWidth="1.2" fill="none" />
                <circle cx="100" cy="38" r="2.4" fill="#fff" />
                <circle cx="100.8" cy="38" r="1.4" fill="#111" />
            </svg>
        );
    }
    if (species === 'whale') {
        // Blue whale — long body, horizontal flukes, ventral grooves
        return (
            <svg viewBox="0 0 240 100" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%', display: 'block' }}>
                <defs>
                    <linearGradient id="whaleBody" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"  stopColor="#5d7a94" />
                        <stop offset="55%" stopColor="#3d5672" />
                        <stop offset="100%" stopColor="#1f3042" />
                    </linearGradient>
                </defs>
                {/* tail flukes (horizontal crescent) */}
                <path d="M 40 50 L 8 22 Q 22 42 18 50 Q 22 58 8 78 Z" fill="#2f4458" />
                <path d="M 40 50 L 14 26 Q 26 44 22 50 Q 26 56 14 74 Z" fill="#44607c" opacity="0.8" />
                {/* body */}
                <path d="M 38 50 Q 50 14 140 14 Q 210 18 225 50 Q 210 82 140 86 Q 50 86 38 50 Z" fill="url(#whaleBody)" />
                {/* lighter belly */}
                <path d="M 60 70 Q 140 90 210 66 Q 200 82 140 86 Q 70 86 60 70 Z" fill="#8ca3b8" opacity="0.55" />
                {/* ventral grooves */}
                <g stroke="#263649" strokeWidth="0.9" fill="none" opacity="0.75">
                    <path d="M 70 72 Q 140 88 200 68" />
                    <path d="M 80 76 Q 140 90 195 72" />
                    <path d="M 90 80 Q 140 92 190 76" />
                </g>
                {/* dorsal fin */}
                <path d="M 145 14 L 158 2 L 170 16 Z" fill="#2f4458" />
                {/* pectoral fin */}
                <path d="M 108 68 L 96 94 L 140 74 Z" fill="#2f4458" />
                {/* mouth line */}
                <path d="M 218 54 Q 190 60 140 62" stroke="#1a2634" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                {/* eye */}
                <circle cx="205" cy="50" r="1.8" fill="#fff" />
                <circle cx="205.3" cy="50" r="1.2" fill="#0e0e0e" />
                {/* blowhole */}
                <ellipse cx="165" cy="20" rx="2.5" ry="1" fill="#1a2634" />
            </svg>
        );
    }
    if (species === 'shark') {
        // Grey reef shark — pointed snout, big dorsal, crescent tail, gills
        return (
            <svg viewBox="0 0 240 100" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%', display: 'block' }}>
                <defs>
                    <linearGradient id="sharkBody" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"  stopColor="#8a98a5" />
                        <stop offset="55%" stopColor="#4a5866" />
                        <stop offset="100%" stopColor="#2a3642" />
                    </linearGradient>
                </defs>
                {/* caudal tail (asymmetric crescent, upper lobe longer) */}
                <path d="M 40 50 L 10 6 Q 28 40 25 50 Q 28 60 18 90 Z" fill="#3a4856" />
                <path d="M 40 50 L 18 14 Q 32 42 28 50 Q 32 58 22 84 Z" fill="#566775" opacity="0.7" />
                {/* body — torpedo shape tapered to pointed snout */}
                <path d="M 40 50 Q 40 22 130 20 Q 205 24 228 48 Q 228 50 228 52 Q 205 76 130 80 Q 40 78 40 50 Z" fill="url(#sharkBody)" />
                {/* lighter belly */}
                <path d="M 60 68 Q 150 86 215 66 Q 205 76 130 80 Q 70 80 60 68 Z" fill="#c4ced7" opacity="0.6" />
                {/* dorsal fin */}
                <path d="M 130 22 L 146 0 L 165 24 Z" fill="#3a4856" />
                {/* 2nd (smaller) dorsal */}
                <path d="M 82 26 L 92 14 L 102 27 Z" fill="#3a4856" opacity="0.9" />
                {/* pectoral fin */}
                <path d="M 120 68 L 102 95 L 148 74 Z" fill="#3a4856" />
                {/* pelvic fin */}
                <path d="M 80 72 L 74 88 L 96 76 Z" fill="#3a4856" opacity="0.85" />
                {/* gill slits */}
                <g stroke="#1f2a36" strokeWidth="1.2" strokeLinecap="round" opacity="0.7">
                    <path d="M 175 38 L 175 58" />
                    <path d="M 182 40 L 182 58" />
                    <path d="M 189 42 L 189 58" />
                    <path d="M 196 44 L 196 58" />
                </g>
                {/* eye */}
                <circle cx="212" cy="44" r="2.2" fill="#fff" />
                <circle cx="212.5" cy="44" r="1.3" fill="#0e0e0e" />
                {/* mouth (menacing underbite) */}
                <path d="M 227 52 Q 218 60 205 60 L 200 58" stroke="#1a2028" strokeWidth="1.3" fill="none" strokeLinecap="round" />
                <path d="M 208 58 L 210 60 M 213 58 L 215 60 M 218 58 L 220 60" stroke="#ffffff" strokeWidth="0.8" opacity="0.9" />
            </svg>
        );
    }
    // yellowTang — solid bright yellow, pointed snout, white spine near tail
    return (
        <svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%', display: 'block' }}>
            <defs>
                <radialGradient id="ytBody" cx="50%" cy="40%" r="60%">
                    <stop offset="0%" stopColor="#ffe14a" />
                    <stop offset="80%" stopColor="#f2c000" />
                    <stop offset="100%" stopColor="#a87b00" />
                </radialGradient>
            </defs>
            <path d="M 34 18 Q 54 4 82 18 Q 90 24 90 32 L 45 32 Z" fill="#e5a80a" />
            <path d="M 34 62 Q 54 76 82 62 Q 90 56 90 48 L 45 48 Z" fill="#e5a80a" />
            <path d="M 22 40 L 4 22 Q 9 40 4 58 Z" fill="#f2c000" />
            <path d="M 60 40 Q 110 20 108 40 Q 110 60 60 40" fill="url(#ytBody)" />
            {/* white spine spot */}
            <circle cx="28" cy="40" r="2" fill="#fff" opacity="0.9" />
            <circle cx="100" cy="38" r="2.4" fill="#fff" />
            <circle cx="100.7" cy="38" r="1.4" fill="#111" />
            <path d="M 109 41 L 113 41.5" stroke="#8a6a06" strokeWidth="1" strokeLinecap="round" />
        </svg>
    );
}

/* ── Reef corner SVGs — dark silhouettes with colorful highlights ── */

function LeftReef() {
    return (
        <svg viewBox="0 0 500 320" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMinYMax meet"
             style={{ width: '100%', height: '100%', display: 'block' }}>
            {/* dark rock silhouette base */}
            <path d="M 0 320 L 0 180 Q 60 100 140 170 Q 200 130 280 200 Q 340 220 360 260 Q 340 290 260 300 Q 120 320 0 320 Z"
                fill="#1a1208" />
            <path d="M 0 320 L 0 200 Q 80 160 150 210 Q 210 200 280 240 Q 320 260 340 290 L 0 320 Z"
                fill="#2a1e12" />
            {/* blue gorgonian sea fan (left) */}
            <g transform="translate(40 180)">
                <path d="M 0 100 Q 5 50 30 10 Q 35 40 55 30 Q 50 60 70 50 Q 55 80 80 78" stroke="#3a6aa8" strokeWidth="3" fill="none" strokeLinecap="round" />
                <path d="M 10 95 Q 20 55 45 25 Q 48 50 65 45" stroke="#8cb6d9" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.8" />
                <path d="M 5 90 Q 15 60 25 35" stroke="#3a6aa8" strokeWidth="2" fill="none" strokeLinecap="round" />
                <path d="M 18 88 Q 28 50 50 18" stroke="#6d9bc6" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.7" />
            </g>
            {/* brown barrel sponge */}
            <g transform="translate(120 220)">
                <ellipse cx="30" cy="50" rx="40" ry="18" fill="#3a2a18" />
                <path d="M -10 50 L -10 10 Q 30 -4 70 10 L 70 50 Z" fill="#5a3d1c" />
                <ellipse cx="30" cy="10" rx="40" ry="12" fill="#3a2410" />
                <ellipse cx="30" cy="10" rx="32" ry="8" fill="#1a0f05" />
                {/* texture dots */}
                <g fill="#2a1a0a" opacity="0.6">
                    <circle cx="0" cy="25" r="1.5" /><circle cx="15" cy="35" r="1.5" /><circle cx="40" cy="22" r="1.5" />
                    <circle cx="55" cy="35" r="1.5" /><circle cx="25" cy="45" r="1.2" /><circle cx="48" cy="48" r="1.2" />
                </g>
            </g>
            {/* yellow tube sponges */}
            <g transform="translate(40 240)">
                <rect x="0"  y="0"  width="8" height="70" rx="4" fill="#d89018" />
                <rect x="12" y="-10" width="9" height="80" rx="4" fill="#f2b030" />
                <rect x="25" y="5"  width="7" height="65" rx="3" fill="#d89018" />
                <rect x="36" y="-5" width="9" height="75" rx="4" fill="#e6a024" />
                <ellipse cx="4" cy="0" rx="4" ry="1.5" fill="#2a1500" />
                <ellipse cx="17" cy="-10" rx="4.5" ry="1.8" fill="#2a1500" />
                <ellipse cx="29" cy="5" rx="3.5" ry="1.4" fill="#2a1500" />
                <ellipse cx="40" cy="-5" rx="4.5" ry="1.8" fill="#2a1500" />
            </g>
            {/* red anemone tentacles */}
            <g transform="translate(230 240)" stroke="#c03020" strokeWidth="2" fill="none" strokeLinecap="round">
                <path d="M 0 60 Q 2 30 -5 10" />
                <path d="M 8 60 Q 10 28 6 8" />
                <path d="M 18 60 Q 20 26 22 6" />
                <path d="M 28 60 Q 28 28 34 10" />
                <path d="M 38 60 Q 38 30 44 14" />
                <path d="M 14 60 Q 14 30 14 8" stroke="#e05030" />
                <path d="M 24 60 Q 24 30 28 8" stroke="#e05030" />
            </g>
            {/* green leather coral */}
            <g transform="translate(195 268)" fill="#2a6b3a">
                <circle cx="0" cy="20" r="7" />
                <circle cx="10" cy="14" r="8" />
                <circle cx="22" cy="18" r="6" />
                <circle cx="6" cy="28" r="6" />
                <circle cx="18" cy="28" r="7" />
                <circle cx="28" cy="26" r="5" />
            </g>
            {/* pale white stick coral */}
            <g transform="translate(85 190)" stroke="#d0c8b0" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.85">
                <path d="M 0 60 Q 3 35 -4 10" />
                <path d="M 8 60 Q 8 32 12 8" />
                <path d="M 16 60 Q 18 30 26 6" />
                <path d="M 0 40 L -8 28" />
                <path d="M 12 30 L 20 20" />
            </g>
        </svg>
    );
}

function RightReef() {
    return (
        <svg viewBox="0 0 500 320" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMaxYMax meet"
             style={{ width: '100%', height: '100%', display: 'block' }}>
            {/* dark rock silhouette base */}
            <path d="M 500 320 L 500 180 Q 440 110 360 180 Q 300 140 220 210 Q 160 230 140 260 Q 160 290 240 300 Q 380 320 500 320 Z"
                fill="#1a1208" />
            <path d="M 500 320 L 500 200 Q 420 170 350 220 Q 290 210 220 250 Q 180 268 160 290 L 500 320 Z"
                fill="#2a1e12" />
            {/* red soft coral cluster (right) */}
            <g transform="translate(360 180)" fill="#a6242a">
                <path d="M 20 130 Q -10 80 10 30 Q 30 10 50 0 Q 70 20 80 60 Q 90 100 60 130 Z" />
                <path d="M 35 125 Q 20 90 30 45 Q 50 20 65 30 Q 75 70 65 120 Z" fill="#c63032" opacity="0.9" />
                <path d="M 40 120 Q 36 80 46 42 Q 58 36 65 54 Q 64 90 58 115" fill="#e0444c" opacity="0.7" />
                {/* polyp dots */}
                <g fill="#ffe8b0" opacity="0.7">
                    <circle cx="25" cy="80" r="1.5" /><circle cx="40" cy="65" r="1.2" /><circle cx="55" cy="50" r="1.3" />
                    <circle cx="45" cy="95" r="1.3" /><circle cx="60" cy="85" r="1.2" /><circle cx="30" cy="110" r="1.3" />
                    <circle cx="52" cy="110" r="1.4" /><circle cx="67" cy="98" r="1.2" />
                </g>
            </g>
            {/* green staghorn coral */}
            <g transform="translate(280 230)" stroke="#5a8c3a" strokeWidth="2.5" fill="none" strokeLinecap="round">
                <path d="M 0 80 Q 2 40 -4 10" />
                <path d="M 0 50 L -10 38" />
                <path d="M 10 75 Q 12 35 18 10" />
                <path d="M 10 45 L 20 30" />
                <path d="M 22 78 Q 24 40 30 14" />
                <path d="M 22 50 L 32 38" />
                <path d="M 34 78 Q 36 40 44 10" stroke="#6ba044" />
            </g>
            {/* orange sponge cluster */}
            <g transform="translate(300 260)">
                <ellipse cx="10" cy="38" rx="15" ry="6" fill="#3a1a08" />
                <path d="M 0 38 L 4 2 Q 10 -2 16 2 L 20 38 Z" fill="#d86420" />
                <ellipse cx="10" cy="2" rx="8" ry="2.5" fill="#5a2810" />
            </g>
            {/* dark rock protrusion */}
            <path d="M 420 250 Q 460 220 480 250 Q 470 290 430 290 Z" fill="#241810" />
            {/* small tan branching coral */}
            <g transform="translate(420 240)" stroke="#a07a4a" strokeWidth="1.8" fill="none" strokeLinecap="round">
                <path d="M 0 50 Q 3 30 -4 8" />
                <path d="M 10 50 Q 12 28 18 6" />
                <path d="M 22 50 Q 24 30 30 12" />
                <path d="M 8 25 L 0 15" />
                <path d="M 18 22 L 28 12" />
            </g>
            {/* red sea fan (far right) */}
            <g transform="translate(460 180)" stroke="#c04030" strokeWidth="2" fill="none" strokeLinecap="round">
                <path d="M 0 130 Q 8 70 -10 20" />
                <path d="M 5 125 Q 15 75 10 25" stroke="#e04a35" />
                <path d="M -5 130 Q 0 80 -18 30" />
                <path d="M 0 70 L -12 50" />
                <path d="M 5 60 L -5 45" />
            </g>
        </svg>
    );
}

/* Tiny deterministic PRNG — seeded so one activation produces one stable scene. */
function mulberry32(seed: number) {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

interface FishConfig {
    species: FishSpecies;
    top: number;           // percent
    width: number;         // px
    dir: 'ltr' | 'rtl';
    duration: number;      // s
    delay: number;         // s (negative to stagger into the loop)
}

function aspectFor(species: FishSpecies): number {
    if (species === 'whale' || species === 'shark') return 100 / 240; // 0.417
    return 80 / 120;                                                   // 0.667 (reef fish)
}

function buildScene(seed: number): FishConfig[] {
    const rng = mulberry32(seed * 997 + 12345);
    const pick = <T,>(pool: T[]): T => pool[Math.floor(rng() * pool.length)];

    // Small-fish pool weighted toward a few common species so each scene feels varied but not chaotic
    const smallPool: FishSpecies[] = [
        'butterflyfish', 'butterflyfish',
        'clownfish', 'clownfish',
        'yellowTang', 'yellowTang',
        'regalTang',
        'copperband',
        'emperor',
    ];

    const smallCount = 9 + Math.floor(rng() * 4); // 9–12 small fish
    const fish: FishConfig[] = Array.from({ length: smallCount }, () => ({
        species: pick(smallPool),
        top: 6 + rng() * 54,                  // upper-middle band, keep clear of reefs
        width: 72 + Math.round(rng() * 90),   // 72–162 px
        dir: rng() < 0.5 ? 'ltr' : 'rtl',
        duration: 22 + rng() * 18,            // 22–40 s traverse
        delay: -rng() * 30,
    }));

    // 0–1 whale (bigger, slower, deeper)
    if (rng() < 0.55) {
        fish.push({
            species: 'whale',
            top: 18 + rng() * 22,
            width: 280 + Math.round(rng() * 120),
            dir: rng() < 0.5 ? 'ltr' : 'rtl',
            duration: 60 + rng() * 30,
            delay: -rng() * 80,
        });
    }

    // 0–2 sharks
    const sharkCount = rng() < 0.8 ? (rng() < 0.4 ? 2 : 1) : 0;
    for (let i = 0; i < sharkCount; i++) {
        fish.push({
            species: 'shark',
            top: 20 + rng() * 40,
            width: 200 + Math.round(rng() * 80),
            dir: rng() < 0.5 ? 'ltr' : 'rtl',
            duration: 40 + rng() * 25,
            delay: -rng() * 50,
        });
    }

    return fish;
}

export default function Aquarium() {
    const [active, setActive] = useState(false);
    const [sceneSeed, setSceneSeed] = useState(() => Math.floor(Math.random() * 1_000_000));
    const timerRef = useRef<number | null>(null);
    const activeRef = useRef(active);
    activeRef.current = active;
    const activatedAtRef = useRef(0);

    // Reshuffle the cast every time the screensaver activates
    useEffect(() => {
        if (active) {
            activatedAtRef.current = performance.now();
            setSceneSeed(Math.floor(Math.random() * 1_000_000));
        }
    }, [active]);

    const fish = useMemo(() => buildScene(sceneSeed), [sceneSeed]);

    useEffect(() => {
        let enabled = readAquariumEnabled();
        let idleMs = readAquariumIdleMs();
        let arrowUpCount = 0;
        let arrowResetTimer: number | null = null;
        let tabVisible = !document.hidden;

        const clearIdleTimer = () => {
            if (timerRef.current) { window.clearTimeout(timerRef.current); timerRef.current = null; }
        };
        const arm = () => {
            clearIdleTimer();
            if (!enabled || !tabVisible) return;
            timerRef.current = window.setTimeout(() => setActive(true), idleMs);
        };
        const resetArrowCount = () => {
            arrowUpCount = 0;
            if (arrowResetTimer) { window.clearTimeout(arrowResetTimer); arrowResetTimer = null; }
        };

        const onOtherActivity = () => {
            resetArrowCount();
            if (activeRef.current) setActive(false);
            arm();
        };
        const onMouseMove = () => {
            if (activeRef.current) {
                // Brief grace period so the click that launched it (or the spurious
                // first mousemove) doesn't dismiss it instantly
                if (performance.now() - activatedAtRef.current < 600) return;
                setActive(false);
            }
            arm();
        };

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowUp') {
                arrowUpCount += 1;
                if (arrowResetTimer) window.clearTimeout(arrowResetTimer);
                arrowResetTimer = window.setTimeout(resetArrowCount, ARROW_SEQUENCE_TIMEOUT);
                if (arrowUpCount >= 3) {
                    resetArrowCount();
                    setActive(true);
                    clearIdleTimer();
                    return;
                }
                if (activeRef.current) setActive(false);
                arm();
                return;
            }
            resetArrowCount();
            if (activeRef.current) setActive(false);
            arm();
        };

        const onVisibility = () => {
            tabVisible = !document.hidden;
            if (!tabVisible) clearIdleTimer();
            else arm();
        };

        const onSettingsChanged = () => {
            enabled = readAquariumEnabled();
            idleMs = readAquariumIdleMs();
            if (!enabled && activeRef.current) setActive(false);
            arm();
        };

        const onOpenRequest = () => {
            resetArrowCount();
            clearIdleTimer();
            setActive(true);
        };

        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('mousemove', onMouseMove, { passive: true });
        (['mousedown', 'touchstart', 'scroll', 'wheel'] as const).forEach(ev =>
            window.addEventListener(ev, onOtherActivity, { passive: true }));
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('aquarium-settings-changed', onSettingsChanged);
        window.addEventListener('aquarium-open', onOpenRequest);
        arm();

        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('mousemove', onMouseMove);
            (['mousedown', 'touchstart', 'scroll', 'wheel'] as const).forEach(ev =>
                window.removeEventListener(ev, onOtherActivity));
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('aquarium-settings-changed', onSettingsChanged);
            window.removeEventListener('aquarium-open', onOpenRequest);
            clearIdleTimer();
            if (arrowResetTimer) window.clearTimeout(arrowResetTimer);
        };
    }, []);

    if (!active) return null;

    const bubbles = Array.from({ length: 18 }, (_, i) => ({
        left: i % 2 === 0 ? 4 + ((i * 7) % 28) : 68 + ((i * 5) % 28),   // rise from reef corners
        size: 4 + ((i * 3) % 5) * 2,
        duration: 8 + ((i * 2) % 7),
        delay: -((i * 0.73) % 10),
        drift: (i % 2 === 0 ? 1 : -1) * (6 + (i % 4) * 4),
    }));

    return (
        <div className="aquarium" aria-hidden="true" onClick={() => setActive(false)}>
            <div className="aquarium-reef aquarium-reef-left"><LeftReef /></div>
            <div className="aquarium-reef aquarium-reef-right"><RightReef /></div>
            <div className="aquarium-watermark">
                <img src={watermark} alt="" draggable={false} />
            </div>
            <div className="aquarium-layer">
                {fish.map((f, i) => (
                    <div
                        key={i}
                        className={`aquarium-fish aquarium-fish-${f.dir}`}
                        style={{
                            top: `${f.top}%`,
                            width: `${f.width}px`,
                            height: `${Math.round(f.width * aspectFor(f.species))}px`,
                            animationDuration: `${f.duration}s`,
                            animationDelay: `${f.delay}s`,
                        }}
                    >
                        <FishSvg species={f.species} />
                    </div>
                ))}
            </div>
            <div className="aquarium-layer">
                {bubbles.map((b, i) => (
                    <span
                        key={i}
                        className="aquarium-bubble"
                        style={{
                            left: `${b.left}%`,
                            width: `${b.size}px`,
                            height: `${b.size}px`,
                            animationDuration: `${b.duration}s`,
                            animationDelay: `${b.delay}s`,
                            ['--bubble-drift' as string]: `${b.drift}px`,
                        } as React.CSSProperties}
                    />
                ))}
            </div>
            <div className="aquarium-hint">Move the mouse or press any key to resume</div>
        </div>
    );
}
