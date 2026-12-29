/** コードは .claude/skills/self-review（決定 0045）、話の文は .claude/skills/read-story（決定 0069） */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** 仮の値 */
export const SMALL_FIX_LINES = 30;

const TARGETS = ['apps/web/src', ':(glob)packages/*/src/**'];
const BASE = 'origin/main';
const CODE_RECORD = 'self-review';
const STORY_RECORD = 'read-story';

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

function record(name: string, tree: string): void {
  git(['cat-file', '-e', `${tree}^{tree}`]);
  writeFileSync(gitPath(name), `${branch()} ${tree}\n`);
}
export const done = (tree: string): void => {
  record(CODE_RECORD, tree);
};
export const doneReading = (tree: string): void => {
  record(STORY_RECORD, tree);
};

function recordedTree(name: string): string | undefined {
  const file = gitPath(name);
  if (!existsSync(file)) return undefined;
  const [on, tree] = readFileSync(file, 'utf8').trim().split(' ');
  return on === branch() ? tree : undefined;
}

/** 画像などは1行と数える */
function changedLines(from: string): Map<string, number> {
  const out = git(['diff', '--numstat', '--no-renames', from, 'HEAD', '--', ...TARGETS]);
  const rows = out === '' ? [] : out.split('\n').map((l) => l.split('\t'));
  return new Map(
    rows.map(([added, removed, path]) => [path ?? '', Number(added) + Number(removed) || 1]),
  );
}

/** 遊ぶ人に見える文の行だけを数える。目的や種類、字下げの直しで、読み直しを求めないため */
function changedStoryLines(from: string): Map<string, number> {
  const shape = ['-U0', '-w', '--no-color', '--default-prefix', '--no-renames', '--diff-filter=d'];
  const files = git(['diff', ...shape, from, 'HEAD', '--', 'scenarios'])
    .split(/^diff --git .*$/m)
    .slice(1);
  return new Map(
    files.map((file) => [
      /^\+\+\+ b\/(.*)$/m.exec(file)?.[1] ?? '',
      file.match(/^[+-](?!\s*"(?:aim|until|kind|group)":).*[ぁ-んァ-ヶ一-龠]/gm)?.length ?? 0,
    ]),
  );
}

export function whyRead(): string | undefined {
  const mine = changedStoryLines(git(['merge-base', BASE, 'HEAD']));
  const tree = recordedTree(STORY_RECORD);
  const unread = tree === undefined ? mine : changedStoryLines(tree);
  // 小さいほうを数えるのは、main が同じ話を変えて取り込んだときに、その分を数えないため
  const lines = [...mine].reduce((sum, [path, n]) => sum + Math.min(n, unread.get(path) ?? 0), 0);
  return lines > SMALL_FIX_LINES
    ? `話の文が${String(lines)}行変わっていて、はじめて読む人の目で、まだ読ませていません`
    : undefined;
}

export function whyReview(): string | undefined {
  const mine = changedLines(git(['merge-base', BASE, 'HEAD']));
  if (mine.size === 0) return undefined;
  const tree = recordedTree(CODE_RECORD);
  if (tree === undefined) return `${String(mine.size)}ファイルの変更を、まだレビューしていません`;
  // main を取り込んだだけのファイルは数えない
  const lines = [...changedLines(tree)]
    .filter(([path]) => mine.has(path))
    .reduce((sum, [, n]) => sum + n, 0);
  return lines > SMALL_FIX_LINES ? `レビューのあとに、${String(lines)}行変わっています` : undefined;
}
