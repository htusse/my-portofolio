import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 3000 },
  build: {
    // Render publishes "build".
    outDir: 'build',
    assetsDir: 'static',
    // Browsers from about 2020 on. Vite's own default leaves out more of the older phones.
    target: 'es2020',
    // The licences of the packages in the site.
    license: { fileName: 'static/licenses.md' },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.js',
    include: ['src/**/*.test.{js,jsx}'],
  },
});
