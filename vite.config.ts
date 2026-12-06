import { defineConfig } from 'vite';
import { REPO } from './src/config.ts';

export default defineConfig({
  base: `/${REPO.name}/`,
});
