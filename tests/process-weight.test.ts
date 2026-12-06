import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// 体制が中身より速く育たないように、進め方の文書の行数に上限を置く（docs/process.md「体制を重くしない」）
it('進め方の文書（AGENTS.md と docs/process.md）は合わせて150行以内', () => {
  const root = join(import.meta.dirname, '..');
  const lines = ['AGENTS.md', 'docs/process.md']
    .map((f) => readFileSync(join(root, f), 'utf8').split('\n').length)
    .reduce((a, b) => a + b, 0);
  expect(lines).toBeLessThanOrEqual(150);
});
