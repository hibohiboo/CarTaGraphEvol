import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { name: 'web', globals: true, include: ['tests/**/*.test.ts'] },
});
