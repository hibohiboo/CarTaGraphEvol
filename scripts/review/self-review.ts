/** 手順は .claude/skills/self-review/SKILL.md、理由は docs/decisions/0045 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** 仮の値 */
export const SMALL_FIX_LINES = 30;

const TARGETS = ['apps/web/src', ':(glob)packages/*/src/**'];
const BASE = 'origin/main';

const git = (args: string[], env: NodeJS.ProcessEnv = {}): string =>
  execFileSync('git', args, {
    encoding: 'utf8',
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

const gitPath = (name: string): string => resolve(git(['rev-parse', '--git-path', name]));
const branch = (): string => git(['rev-parse', '--abbrev-ref', 'HEAD']);

/** いまの index を変えずに控える */
export function snapshot(): string {
  const index = gitPath('self-review-index');
  const env = { GIT_INDEX_FILE: index };
  if (existsSync(gitPath('index'))) copyFileSync(gitPath('index'), index);
  try {
    git(['add', '-A', ':/'], env);
    return git(['write-tree'], env);
  } finally {
    rmSync(index, { force: true });
  }
}

export function done(tree: string): void {
  git(['cat-file', '-e', `${tree}^{tree}`]);
  writeFileSync(gitPath('self-review'), `${branch()} ${tree}\n`);
}

function reviewedTree(): string | undefined {
  const file = gitPath('self-review');
  if (!existsSync(file)) return undefined;
  const [name, tree] = readFileSync(file, 'utf8').trim().split(' ');
  return name === branch() ? tree : undefined;
}

/** 画像などは1行と数える */
function changedLines(from: string): Map<string, number> {
  const out = git(['diff', '--numstat', '--no-renames', from, 'HEAD', '--', ...TARGETS]);
  const rows = out === '' ? [] : out.split('\n').map((l) => l.split('\t'));
  return new Map(
    rows.map(([added, removed, path]) => [path ?? '', Number(added) + Number(removed) || 1]),
  );
}

export function whyReview(): string | undefined {
  const mine = changedLines(git(['merge-base', BASE, 'HEAD']));
  if (mine.size === 0) return undefined;
  const tree = reviewedTree();
  if (tree === undefined) return `${String(mine.size)}ファイルの変更を、まだレビューしていません`;
  // main を取り込んだだけのファイルは数えない
  const lines = [...changedLines(tree)]
    .filter(([path]) => mine.has(path))
    .reduce((sum, [, n]) => sum + n, 0);
  return lines > SMALL_FIX_LINES ? `レビューのあとに、${String(lines)}行変わっています` : undefined;
}
