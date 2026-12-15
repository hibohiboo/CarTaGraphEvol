import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// VRT は Playwright の公式コンテナで撮る。コンテナの版と @playwright/test の版がずれると、
// ブラウザが見つからないか、描画が変わって基準と合わなくなる（#13）。
// 版を ci.yml に書くと、Dependabot が package.json だけ上げたときにずれる（#134）。
// そこで CI が package-lock.json から版を読む（#136）。ci.yml に版を書き戻していないかを見張る。
it('CI の Playwright コンテナの版は、ci.yml に書かず package-lock.json から読む', () => {
  const ci = readFileSync(join(import.meta.dirname, '..', '.github/workflows/ci.yml'), 'utf8');
  expect(ci).not.toMatch(/mcr\.microsoft\.com\/playwright:v\d/);
  expect(ci).toContain(
    'mcr.microsoft.com/playwright:v${{ needs.playwright-version.outputs.version }}-noble',
  );
  expect(ci).toContain("packages['node_modules/@playwright/test'].version");
});
