import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { REPO } from '@cartagraph/lint/repo.ts';

export default defineConfig({
  // GitHub Pages はリポジトリ名の下に置く。PR のプレビュー（Cloudflare Pages、#46）は BASE_PATH=/ でルートに置く
  base: process.env.BASE_PATH ?? `/${REPO.name}/`,
  plugins: [react()],
});
