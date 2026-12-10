import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/admin/__tests__/setup.js'],
    include: [
      'src/admin/__tests__/**/*.test.{js,jsx}',
      'src/customer/__tests__/**/*.test.{js,jsx}',
      'src/shared/__tests__/**/*.test.{js,jsx}',
    ],
  },
});
