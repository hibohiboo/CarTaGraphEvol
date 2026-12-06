import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const hook = join(import.meta.dirname, '..', '.githooks', 'commit-msg');

/** 一時リポジトリで、指定したブランチにいるときのフックの結果を返す */
function runHook(branch: string, message: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'commit-msg-'));
  execFileSync('git', ['init', '-q', '-b', branch], { cwd: dir });
  const file = join(dir, 'MSG');
  writeFileSync(file, message);
  execFileSync('sh', [hook, file], { cwd: dir });
  return readFileSync(file, 'utf8');
}

describe('commit-msg フック', () => {
  it('id/<番号> のブランチでは、1行目の末尾に #<番号> を付ける', () => {
    expect(runHook('id/12', 'feat: なにか\n\n本文\n')).toBe('feat: なにか #12\n\n本文\n');
  });
  it('前に区切りがあっても読む（feature/id/3）', () => {
    expect(runHook('feature/id/3', 'fix: なにか\n')).toBe('fix: なにか #3\n');
  });
  it('すでに同じ番号があれば付けない', () => {
    expect(runHook('id/12', 'feat: なにか #12\n')).toBe('feat: なにか #12\n');
  });
  it('#123 があっても #12 とは見なさない', () => {
    expect(runHook('id/12', 'feat: なにか #123\n')).toBe('feat: なにか #123 #12\n');
  });
  it('id/<番号> でないブランチでは何もしない', () => {
    expect(runHook('main', 'feat: なにか\n')).toBe('feat: なにか\n');
  });
});
