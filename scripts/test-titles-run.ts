/** BASE は比べる相手（CI では origin/main）、ADVERSARIAL は npm run test:adversarial の JSON */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { summaryOf } from './adversarial.ts';
import { compare, noteOf, titlesOf, type FileChange } from './test-titles.ts';

const git = (...args: string[]): string =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const base = git('merge-base', process.env.BASE ?? 'origin/main', 'HEAD').trim();
const sha = process.env.SHA ?? git('rev-parse', 'HEAD').trim();

const fileOnBase = (file: string): string => {
  try {
    return git('show', `${base}:${file}`);
  } catch {
    return '';
  }
};
const fileNow = (file: string): string => {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return '';
  }
};

const files = git('diff', '--name-only', base, 'HEAD', '--', '*.test.ts', '*.spec.ts')
  .split('\n')
  .filter(Boolean);
const changes: FileChange[] = files.map((f) =>
  compare(f, titlesOf(fileOnBase(f)), titlesOf(fileNow(f))),
);
const adversarialResult = (): unknown => {
  try {
    return JSON.parse(readFileSync(process.env.ADVERSARIAL ?? 'adversarial-result.json', 'utf8'));
  } catch {
    return undefined;
  }
};
const summary = summaryOf(adversarialResult(), process.cwd());
process.stdout.write(`${noteOf(changes, sha, summary)}\n`);
