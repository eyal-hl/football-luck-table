import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// The folder the site is served from: GitHub Pages sets /football-luck-table/, locally it is the root.
const base = process.env.VITE_BASE_URL ?? '/';

export default defineConfig({
  plugins: [react()],
  base,
  // Badges stay separate files, so the page itself stays small.
  build: { assetsInlineLimit: 0 },
  test: {
    environment: 'node',
  },
});
