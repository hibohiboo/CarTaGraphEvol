import { describe, expect, it } from 'vitest';
import { isAdversarial, summaryNote, summaryOf } from '../scripts/adversarial.ts';
import { compare, noteOf, titlesOf } from '../scripts/test-titles.ts';

/** vitest の JSON の結果の形（読むところだけ） */
const result = {
  testResults: [
    {
      name: '/repo/packages/core/tests/game/play.adversarial.test.ts',
      assertionResults: [
        { ancestorTitles: ['カードを出す'], title: '長い名前でも崩れない', status: 'failed' },
        { ancestorTitles: ['カードを出す'], title: '空の手札', status: 'passed' },
        { ancestorTitles: [], title: '過剰', status: 'skipped' },
      ],
    },
  ],
};

describe('敵対的テスト（#155）', () => {
  it('ファイル名が *.adversarial.test.ts なら敵対的テスト', () => {
    expect(isAdversarial('packages/core/tests/game/play.adversarial.test.ts')).toBe(true);
    expect(isAdversarial('packages/core/tests/game/play.test.ts')).toBe(false);
  });
  it('vitest の結果から、落ちたテストを「ファイル ＞ describe ＞ it」で並べ、通った数と見送った数を数える', () => {
    expect(summaryOf(result, '/repo')).toEqual({
      failed: [
        'packages/core/tests/game/play.adversarial.test.ts ＞ カードを出す ＞ 長い名前でも崩れない',
      ],
      passed: 1,
      skipped: 1,
    });
    expect(summaryOf({ x: 1 }, '/repo')).toBeUndefined();
  });
  it('いまの失敗をコメントに書く。失敗が無ければ「なし」、敵対的テストが無ければ書かない', () => {
    const note = summaryNote(summaryOf(result, '/repo')).join('\n');
    expect(note).toContain('**敵対的テストのいまの失敗（1）**（通った 1・見送り 1。');
    expect(note).toContain(
      '- packages/core/tests/game/play.adversarial.test.ts ＞ カードを出す ＞',
    );
    expect(summaryNote({ failed: [], passed: 2, skipped: 0 })[0]).toBe(
      '**敵対的テストのいまの失敗**：なし（通った 2・見送り 0）',
    );
    expect(summaryNote({ failed: [], passed: 0, skipped: 0 })).toEqual([]);
    expect(summaryNote(undefined)).toEqual([]);
  });
  it('PR のコメントでは、足したテストを通常と敵対的に分けて書く', () => {
    const added = titlesOf("it('a', () => {});");
    const note = noteOf(
      [compare('x.test.ts', new Map(), added), compare('x.adversarial.test.ts', new Map(), added)],
      'abcdef0',
      { failed: ['x.adversarial.test.ts ＞ a'], passed: 0, skipped: 0 },
    );
    expect(note).toContain('**足した・通常（1）**\n- `x.test.ts`');
    expect(note).toContain('**足した・敵対的（1）**\n- `x.adversarial.test.ts`');
    expect(note).toContain('**敵対的テストのいまの失敗（1）**');
  });
});
