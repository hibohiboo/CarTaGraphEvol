/**
 * PR で足した・変えた・消したテストの名前を、PR のコメントの本文にして出す（#113）。
 * BASE（比べる相手。CI では origin/main）との分かれ目から、テストのファイル（*.test.ts・*.spec.ts）を比べる。
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { compare, noteOf, titlesOf, type FileChange } from './test-titles.ts';

const git = (...args: string[]): string =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const base = git('merge-base', process.env.BASE ?? 'origin/main', 'HEAD').trim();
const sha = process.env.SHA ?? git('rev-parse', 'HEAD').trim();

/** main のときのファイル。無ければ空 */
const before = (file: string): string => {
  try {
    return git('show', `${base}:${file}`);
  } catch {
    return '';
  }
};
/** いまのファイル。消えていれば空 */
const after = (file: string): string => {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return '';
  }
};

const files = git('diff', '--name-only', base, 'HEAD', '--', '*.test.ts', '*.spec.ts')
  .split('\n')
  .filter(Boolean);
const changes: FileChange[] = files.map((f) => compare(f, titlesOf(before(f)), titlesOf(after(f))));
process.stdout.write(`${noteOf(changes, sha)}\n`);
