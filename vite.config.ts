import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The site is served from https://rizavur.github.io/dev-reference/,
// so every built asset path must start with /dev-reference/.
export default defineConfig({
  base: '/dev-reference/',
  plugins: [react()],
  build: {
    target: 'es2022',
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
