import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// VRT は Playwright の公式コンテナで撮る。コンテナの版と @playwright/test の版がずれると、
// ブラウザが見つからないか、描画が変わって基準と合わなくなる（#13）。Dependabot が片方だけ上げたら、ここで止まる。
it('CI の Playwright コンテナの版は、@playwright/test の版と同じ', () => {
  const root = join(import.meta.dirname, '..');
  const ci = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');
  const image = /mcr\.microsoft\.com\/playwright:v([\d.]+)-/.exec(ci)?.[1];
  const installed: unknown = JSON.parse(
    readFileSync(join(root, 'node_modules/@playwright/test/package.json'), 'utf8'),
  );
  const version =
    typeof installed === 'object' && installed !== null && 'version' in installed
      ? installed.version
      : undefined;
  expect(image).toBe(version);
});
