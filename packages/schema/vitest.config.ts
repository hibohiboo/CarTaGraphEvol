import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { name: 'schema', globals: true, include: ['tests/**/*.test.ts'] },
});
