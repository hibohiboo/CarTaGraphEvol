import { describe, expect, it } from 'vitest';
import { entered, messagesOf } from '../src/domain/game/messages.ts';
import { playCard, startPlay } from '../src/domain/game/play.ts';
import { checkScenario } from '../src/domain/scenario/check.ts';
import { book, character, scenario } from './fixtures.ts';

const card = (id: string) => {
  const c = book.cards[id];
  if (!c) throw new Error(id);
  return c;
};

describe('メッセージの窓で読むもの（#50）', () => {
  it('始めたときは、場面の見出しと説明', () => {
    const play = startPlay(scenario(), character);
    expect(entered(play)).toBe(true);
    expect(messagesOf(play)).toEqual([
      { kind: 'title', text: 'はじめ' },
      { kind: 'line', text: '{名前}は{生まれ}の出', path: ['beats', 'a', 'text', 0] },
    ]);
  });
  it('とどまったときは、応えだけ（場面の説明をもう一度は読ませない）', () => {
    const play = playCard(startPlay(scenario(), character), card('talk'));
    expect(entered(play)).toBe(false);
    expect(messagesOf(play)).toEqual([
      { kind: 'line', text: '話した', path: ['beats', 'a', 'byCard', 'talk', 'text', 0] },
    ]);
  });
  it('場面を移ったときは、応えのあとに次の場面の見出しと説明', () => {
    const play = playCard(startPlay(scenario(), character), card('push'));
    expect(messagesOf(play).map((m) => m.text)).toEqual(['押し通った', 'おわり', 'おわり']);
  });
  it('結末でない場面に、いまの状況が無ければ止まる', () => {
    const s = scenario();
    if (s.beats.a) delete s.beats.a.situation;
    expect(checkScenario(s, book).map((p) => p.rule)).toEqual(['has-situation']);
  });
});
