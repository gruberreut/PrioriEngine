import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:3001",
    },
  },
  test: {
    // React tests opt into jsdom per file with `// @vitest-environment jsdom`.
    environment: 'node',
    setupFiles: ['./test/setup.ts'],
    coverage: {
      // Vitest 4 reports only the files tests import unless `include` is set;
      // list all of src so untested files show up at 0%, as under Vitest 3.
      include: ['src/**/*.{ts,tsx}'],
    },
  },
});
