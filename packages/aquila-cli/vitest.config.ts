import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: [
      'aquila-libraries/**/*.test.{ts,tsx}',
      'aquila-slices/**/*.test.{ts,tsx}',
      'bin/**/*.test.ts',
      'src/**/*.test.{ts,tsx}',
    ],
  },
});
