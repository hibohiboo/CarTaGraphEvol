import { describe, expect, it } from 'vitest';
import { checkScenario } from '../../src/scenario/check.ts';
import type { Companion, Scenario } from '../../src/scenario/types.ts';
import { book, ending, scenario } from '@cartagraph/schema/tests/fixtures.ts';

const adventurer = { origin: 'o', hp: 3, mp: 0, speed: 6, cards: ['talk'], acts: ['hit'] };

/** 結末 b に join を書き、仲間を1人置いたシナリオ */
function withJoin(c: Partial<Companion> = {}, join = ['mina']): Scenario {
  const s = scenario();
  return {
    ...s,
    companions: { mina: { name: 'ミナ', text: '', adventurer, ...c } },
    beats: { ...s.beats, b: { ...ending(), join } },
  };
}
const problems = (s: Scenario) =>
  checkScenario(s, book).filter((p) => p.rule.startsWith('join') || p.rule === 'adventurer-like');

describe('酒場に登録する仲間の検査（#147）', () => {
  it('結末に、冒険者の値を持つ仲間を書けば、問題なし', () => {
    expect(problems(withJoin())).toEqual([]);
  });
  it('冒険者の値の無い仲間・いない仲間は、登録できない', () => {
    const plain = withJoin();
    plain.companions = { mina: { name: 'ミナ', text: '' } };
    expect(problems(plain).map((p) => p.rule)).toEqual(['join-at-end']);
    expect(problems(withJoin({}, ['gil'])).map((p) => p.rule)).toEqual(['join-at-end']);
  });
  it('結末でないシーンには join を書かない', () => {
    const s = withJoin();
    if (s.beats.a) s.beats.a.join = ['mina'];
    expect(problems(s).map((p) => p.rule)).toEqual(['join-at-end']);
  });
  it('ふつうの冒険者と釣り合わない値・元データに無いカード・長すぎる名前は、見つける', () => {
    const odd = {
      name: 'とても長い名前の魔法使いさん',
      adventurer: { ...adventurer, origin: 'x', hp: 9, cards: ['push', 'peek'], acts: ['nope'] },
    };
    expect(problems(withJoin(odd)).map((p) => p.message)).toEqual([
      '仲間 "mina"の名前が1〜10文字ではありません',
      '仲間 "mina"の生まれ "x" が元データにありません',
      '仲間 "mina"のHP 9 が、3〜3 の外です',
      '仲間 "mina"の職業に当たるカードの枚数 2 が、1〜1 の外です',
      '仲間 "mina"のカード "peek" は、元データに無いか、共通のカードです',
      '仲間 "mina"の技 "nope" が元データにありません',
    ]);
  });
});
