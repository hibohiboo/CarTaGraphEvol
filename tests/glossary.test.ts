import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// 使わないと決めた言葉が、画面・文書・コメントに戻ってこないようにする（#245）。言葉は docs/glossary.md が正
const root = join(import.meta.dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');
const SEEN = ['apps', 'packages', 'scripts', 'tests', '.claude', 'AGENTS.md', 'README.md'];
const DOCS = ['docs/process.md', 'docs/vision.md'];

/** 用語集の表の「使わない」の欄。1つの欄に「・」で並べてよい */
const banned = read('docs/glossary.md')
  .split('\n')
  .filter((line) => line.startsWith('|'))
  .map((line) => line.split('|')[3]?.trim() ?? '')
  .filter((cell) => cell !== '' && cell !== '使わない' && !cell.startsWith('-'))
  .flatMap((cell) => cell.split('・'));

/** 「手札」と、決定の記録のファイル名は、使ってよい */
const allowed = /手札|docs\/decisions\/[^\s`）)]+/g;
const wordsIn = (text: string) => {
  const rest = text.replaceAll(allowed, '');
  return banned.filter((word) => rest.includes(word));
};

describe('用語集（#245）', () => {
  it('使わない言葉を見つける。手札はよい', () => {
    const [first = ''] = banned;
    expect(wordsIn(`${first}を出す`)).toEqual([first]);
    expect(wordsIn('手札を出す')).toEqual([]);
  });
  it('使わない言葉が、アプリ・文書・コメントに無い', () => {
    const files = execFileSync('git', ['ls-files', '-z', ...SEEN, ...DOCS], { cwd: root })
      .toString()
      .split('\0')
      .filter((path) => /\.(tsx?|css|html|md|mjs|json)$/.test(path));
    const found = files.flatMap((path) =>
      read(path)
        .split('\n')
        .flatMap((line, i) => wordsIn(line).map((word) => `${path}:${String(i + 1)} ${word}`)),
    );
    expect(found).toEqual([]);
  });
});
