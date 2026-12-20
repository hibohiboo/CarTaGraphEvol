import { describe, expect, it } from 'vitest';
import { compare, noteOf, titlesOf } from '../scripts/test-titles.ts';

const src = (body: string) => `
describe('装備', () => {
  it('片手は2つまで', () => { ${body} });
  describe('両手', () => {
    it(\`両手は\${'1'}つ\`, () => {});
  });
});
test('見本帳', async () => {});
`;

describe('PR に書くテストの増減（#113）', () => {
  it('テストの名前を「describe ＞ it」で読む。VRT の test も読む', () => {
    expect([...titlesOf(src('')).keys()]).toEqual([
      '装備 ＞ 片手は2つまで',
      "装備 ＞ 両手 ＞ 両手は${'1'}つ",
      '見本帳',
    ]);
  });
  it('足した・中身を変えた・消したテストを分けて書く', () => {
    const before = titlesOf(src('a'));
    const after = titlesOf(src('b').replace("test('見本帳'", "test('見本帳の2'"));
    const change = compare('x.test.ts', before, after);
    expect(change).toEqual({
      file: 'x.test.ts',
      added: ['見本帳の2'],
      changed: ['装備 ＞ 片手は2つまで'],
      removed: ['見本帳'],
    });
    const note = noteOf([change], 'abcdef0123');
    expect(note).toContain('**足した・通常（1）**\n- `x.test.ts`\n  - 見本帳の2');
    expect(note).toContain('コミット abcdef0。');
    expect(noteOf([], 'abc')).toContain('テストの増減はありません。');
  });
  it('it.each・it.skip・it.skipIf(…)(…) と、lint のテスト（RuleTester）の名前も読む（#159）', () => {
    const titles = titlesOf(`
describe('まとめ', () => {
  it.each(['a', 'b'])('%s を読む', () => {});
  it.skip('見送り', () => {});
  it.skipIf(ci)('条件で飛ばす', () => {});
});
new RuleTester().run('ルール', rule, {
  valid: ['ok();', { code: 'fine();' }],
  invalid: [{ code: 'bad();', errors: [] }, { ...at('x.ts', 'made();'), errors: [] }, x],
});
`);
    expect([...titles.keys()]).toEqual([
      'まとめ ＞ %s を読む',
      'まとめ ＞ 見送り',
      'まとめ ＞ 条件で飛ばす',
      'ルール ＞ valid ＞ ok();',
      'ルール ＞ valid ＞ fine();',
      'ルール ＞ invalid ＞ bad();',
      'ルール ＞ invalid ＞ made();',
      'ルール ＞ invalid ＞ x',
    ]);
  });
});
