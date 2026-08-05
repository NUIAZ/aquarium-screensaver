import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
// base './' makes the built assets relative-path, so the same build works at
// a domain root, under a GitHub Pages sub-path, or opened from a file share.
export default defineConfig({
    plugins: [react()],
    base: './',
});
