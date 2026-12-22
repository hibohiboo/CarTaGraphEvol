import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const hook = join(import.meta.dirname, '..', '..', '.githooks', 'pre-push');

/** npm run check と review の代わりに、決めた終わり方をするスクリプトを置いて、フックの終わり方を返す */
function runHook(check: string, review = 'exit 0', ai = ''): number | null {
  const dir = mkdtempSync(join(tmpdir(), 'pre-push-'));
  // review には「-- check」の check が後ろに付くので、# で読み飛ばす
  const scripts = { check, review: `${review} #` };
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ scripts }));
  const env = { ...process.env, CLAUDECODE: ai };
  return spawnSync('sh', [hook], { cwd: dir, stdio: 'ignore', env }).status;
}

describe('pre-push フック（#119・#154）', () => {
  it('npm run check が通れば、push を止めない', () => {
    expect(runHook('exit 0')).toBe(0);
  });
  it('npm run check に落ちたら、push を止める', () => {
    expect(runHook('exit 1')).toBe(1);
  });
  it('レビューがまだなら、AI の push だけを止める（#190）', () => {
    expect(runHook('exit 0', 'exit 1', '1')).toBe(1);
    expect(runHook('exit 0', 'exit 0', '1')).toBe(0);
    expect(runHook('exit 0', 'exit 1')).toBe(0);
  });
});
