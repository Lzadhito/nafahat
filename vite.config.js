import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // scripts/fase0 butuh ffmpeg dan dijalankan dengan node langsung.
  test: { include: ['src/**/*.test.js', 'server/**/*.test.js', 'scripts/*.test.js'] },
});
