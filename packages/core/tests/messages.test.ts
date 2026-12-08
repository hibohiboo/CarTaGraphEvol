import { describe, expect, it } from 'vitest';
import { entered, messagesOf } from '../src/game/messages.ts';
import { playCard, startPlay } from '../src/game/play.ts';
import { checkScenario } from '../src/scenario/check.ts';
import { book, character, scenario } from '@cartagraph/schema/tests/fixtures.ts';

const card = (id: string) => {
  const c = book.cards[id];
  if (!c) throw new Error(id);
  return c;
};

describe('メッセージの窓で読むもの（#50）', () => {
  it('始めたときは、窓で読むものは無い（場面の説明は画面に出す）', () => {
    const play = startPlay(scenario(), character);
    expect(entered(play)).toBe(true);
    expect(messagesOf(play)).toEqual([]);
  });
  it('とどまったときは、応えだけ（場面の説明をもう一度は読ませない）', () => {
    const play = playCard(startPlay(scenario(), character), card('talk'));
    expect(entered(play)).toBe(false);
    expect(messagesOf(play)).toEqual([
      { kind: 'line', text: '話した', path: ['beats', 'a', 'byCard', 'talk', 'text', 0] },
    ]);
  });
  it('場面を移ったときも、窓で読むのは応えだけ', () => {
    const play = playCard(startPlay(scenario(), character), card('push'));
    expect(entered(play)).toBe(true);
    expect(messagesOf(play).map((m) => m.text)).toEqual(['押し通った']);
  });
  it('結末でない場面に、いまの状況が無ければ止まる', () => {
    const s = scenario();
    if (s.beats.a) delete s.beats.a.situation;
    expect(checkScenario(s, book).map((p) => p.rule)).toEqual(['has-situation']);
  });
});
