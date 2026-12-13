import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const hook = join(import.meta.dirname, '..', '.githooks', 'pre-push');

/** textlint の代わりに、決めた終わり方をするスクリプトを置いて、フックの終わり方を返す */
function runHook(textlint: string): number | null {
  const dir = mkdtempSync(join(tmpdir(), 'pre-push-'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ scripts: { textlint } }));
  return spawnSync('sh', [hook], { cwd: dir, stdio: 'ignore' }).status;
}

describe('pre-push フック（#119）', () => {
  it('textlint が通れば、push を止めない', () => {
    expect(runHook('exit 0')).toBe(0);
  });
  it('textlint に落ちたら、push を止める', () => {
    expect(runHook('exit 1')).toBe(1);
  });
});
