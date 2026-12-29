import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  done,
  doneReading,
  SMALL_FIX_LINES,
  snapshot,
  whyRead,
  whyReview,
} from '../../scripts/review/self-review.ts';

const APP = 'apps/web/src/a.ts';
const before = process.cwd();
const git = (...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
const lines = (n: number, word = 'x') => `${word}\n`.repeat(n);
function write(path: string, text: string) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}
function commit(path: string, text: string) {
  write(path, text);
  git('add', '-A');
  git('commit', '-qm', 'c');
}

describe('push の前のレビュー（#190）', () => {
  beforeEach(() => {
    // git のフックの中で流すと、フックを呼んだリポジトリを指す変数が付くので外す
    for (const k of Object.keys(process.env)) if (k.startsWith('GIT_')) delete process.env[k];
    process.chdir(mkdtempSync(join(tmpdir(), 'self-review-')));
    git('init', '-q', '-b', 'main');
    commit('README.md', 'a');
    git('update-ref', 'refs/remotes/origin/main', 'HEAD');
    git('checkout', '-q', '-b', 'id/1');
  });
  afterEach(() => {
    process.chdir(before);
  });

  it('文書・シナリオ・テストだけなら、求めない', () => {
    commit('docs/a.md', 'a');
    commit('scenarios/a.json', '{}');
    commit('packages/core/tests/a.test.ts', 'a');
    expect(whyReview()).toBeUndefined();
  });
  it.each([APP, 'packages/core/src/deep/a.ts'])('%s を変えたら、1行でも求める', (path) => {
    commit(path, 'a\n');
    expect(whyReview()).toContain('まだレビューしていません');
  });
  it('コミットの前に控えた中身も、レビュー済みになる。index は変えない', () => {
    write(APP, lines(100));
    const tree = snapshot();
    expect(git('diff', '--cached', '--name-only')).toBe('');
    done(tree);
    commit(APP, lines(100));
    expect(whyReview()).toBeUndefined();
  });
  it('レビューのあとの直しは、少しなら求めず、積もって超えたら求める', () => {
    commit(APP, lines(100));
    done(snapshot());
    commit(APP, lines(100) + lines(SMALL_FIX_LINES, 'y'));
    expect(whyReview()).toBeUndefined();
    commit(APP, lines(100) + lines(SMALL_FIX_LINES + 1, 'y'));
    expect(whyReview()).toContain(`${String(SMALL_FIX_LINES + 1)}行`);
  });
  it('main を取り込んだだけでは、求めない', () => {
    commit(APP, 'a\n');
    done(snapshot());
    git('checkout', '-q', 'main');
    commit('apps/web/src/b.ts', lines(100));
    git('update-ref', 'refs/remotes/origin/main', 'HEAD');
    git('checkout', '-q', 'id/1');
    git('merge', '-q', '--no-edit', 'main');
    expect(whyReview()).toBeUndefined();
  });
  it('ほかのブランチのレビューは、使わない', () => {
    commit(APP, 'a\n');
    done(snapshot());
    git('checkout', '-q', '-b', 'id/2');
    expect(whyReview()).toContain('まだレビューしていません');
  });
  it('控えていない番号は、レビュー済みにできない', () => {
    expect(() => {
      done('0'.repeat(40));
    }).toThrow();
  });

  describe('話の文（#325）', () => {
    const STORY = 'scenarios/a.json';
    it('少しの直しや、遊ぶ人に見えない行だけの変更では、読ませることを求めない', () => {
      const unseen = lines(100, '"to": "b"') + lines(100, '  "aim": "目的"');
      commit(STORY, lines(SMALL_FIX_LINES, '"文"') + unseen);
      expect(whyRead()).toBeUndefined();
    });
    it('main が同じ話を変えて、それを取り込んでも、その分は数えない', () => {
      git('checkout', '-q', 'main');
      commit(STORY, lines(50, '"文"'));
      git('update-ref', 'refs/remotes/origin/main', 'HEAD');
      git('checkout', '-q', '-B', 'id/1');
      commit(STORY, `"はじめ"\n${lines(50, '"文"')}`);
      doneReading(snapshot());
      git('checkout', '-q', 'main');
      commit(STORY, lines(50, '"文"') + lines(100, '"続き"'));
      git('update-ref', 'refs/remotes/origin/main', 'HEAD');
      git('checkout', '-q', 'id/1');
      git('merge', '-q', '--no-edit', 'main');
      expect(whyRead()).toBeUndefined();
    });
    it('たくさん変えたら求め、読ませたら求めない。コードのレビューでは代わりにならない', () => {
      commit(STORY, lines(SMALL_FIX_LINES + 1, '"文"'));
      done(snapshot());
      expect(whyRead()).toContain(`${String(SMALL_FIX_LINES + 1)}行`);
      doneReading(snapshot());
      expect(whyRead()).toBeUndefined();
    });
    it('読ませたあとに、またたくさん変えたら、もう一度求める', () => {
      commit(STORY, lines(100, '"文"'));
      doneReading(snapshot());
      commit(STORY, lines(100, '"文"') + lines(SMALL_FIX_LINES + 1, '"続き"'));
      expect(whyRead()).toContain(`${String(SMALL_FIX_LINES + 1)}行`);
    });
  });
});
