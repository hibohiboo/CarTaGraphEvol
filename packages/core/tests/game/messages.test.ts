import { describe, expect, it } from 'vitest';
import { hasEnteredScene, messagesOf } from '../../src/game/messages.ts';
import { playCard, startPlay } from '../../src/game/play.ts';
import { checkScenario } from '../../src/scenario/check.ts';
import { book, card, character, scenario } from '@cartagraph/schema/tests/fixtures.ts';

describe('メッセージの窓で読むもの（#50）', () => {
  it('始めたときは、窓で読むものは無い（シーンの描写は画面に出す）', () => {
    const play = startPlay(scenario(), character);
    expect(hasEnteredScene(play)).toBe(true);
    expect(messagesOf(play)).toEqual([]);
  });
  it('とどまったときは、結果だけ（シーンの描写をもう一度は読ませない）', () => {
    const play = playCard(startPlay(scenario(), character), card('talk'));
    expect(hasEnteredScene(play)).toBe(false);
    expect(messagesOf(play)).toEqual([
      { kind: 'line', text: '話した', path: ['beats', 'a', 'byCard', 'talk', 'text', 0] },
    ]);
  });
  it('シーンを移ったときも、窓で読むのは結果だけ', () => {
    const play = playCard(startPlay(scenario(), character), card('push'));
    expect(hasEnteredScene(play)).toBe(true);
    expect(messagesOf(play).map((m) => m.text)).toEqual(['押し通った']);
  });
  it('結末でないシーンに、状況が無ければ止まる', () => {
    const s = scenario();
    if (s.beats.a) delete s.beats.a.situation;
    expect(checkScenario(s, book).map((p) => p.rule)).toEqual(['has-situation']);
  });
});
