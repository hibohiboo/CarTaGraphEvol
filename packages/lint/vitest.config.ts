import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { name: 'lint', globals: true, include: ['tests/**/*.test.ts'] },
});
