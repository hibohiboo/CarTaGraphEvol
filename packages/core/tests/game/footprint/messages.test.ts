import { describe, expect, it } from 'vitest';
import { startAs } from '../../start.ts';
import {
  hasEnteredScene,
  messagesOf,
  readingAt,
  showsSituation,
} from '../../../src/game/footprint/messages.ts';
import { playCard } from '../../../src/game/progress/card.ts';
import { checkScenario } from '../../../src/scenario/check.ts';
import { book, card, character, scenario } from '@cartagraph/schema/tests/fixtures.ts';
import { book as realBook, cave } from '../../cave.ts';

describe('メッセージの窓で読むもの（#50）', () => {
  it('始めたときは、窓で読むものは無い（シーンの描写は画面に出す）', () => {
    const play = startAs(scenario(), character);
    expect(hasEnteredScene(play)).toBe(true);
    expect(messagesOf(play)).toEqual([]);
  });
  it('とどまったときは、結果だけ（シーンの描写をもう一度は読ませない）', () => {
    const play = playCard(startAs(scenario(), character), card('talk'));
    expect(hasEnteredScene(play)).toBe(false);
    expect(messagesOf(play)).toEqual([
      { kind: 'line', text: '話した', path: ['beats', 'a', 'byCard', 'talk', 'text', 0] },
    ]);
  });
  it('シーンを移ったときも、窓で読むのは結果だけ', () => {
    const play = playCard(startAs(scenario(), character), card('push'));
    expect(hasEnteredScene(play)).toBe(true);
    expect(messagesOf(play).map((m) => m.text)).toEqual(['押し通った']);
  });
  it('結末でないシーンに、状況が無ければ止まる', () => {
    const s = scenario();
    if (s.beats.a) delete s.beats.a.situation;
    expect(checkScenario(s, book).map((p) => p.rule)).toEqual(['has-situation']);
  });
});

const paced = (id: 'a' | 'b') => {
  const s = scenario();
  const beat = s.beats[id];
  if (!beat) throw new Error(`${id} がありません`);
  beat.paced = true;
  return s;
};
const texts = (r: ReturnType<typeof readingAt>) => r.messages.map((m) => m.text);

describe('描写を1文ずつ送るシーン（#316）', () => {
  it('入ると描写を窓で読み、読み終えると状況が出る', () => {
    const s = paced('a');
    const play = startAs(s, character);
    expect(readingAt(play, 0)).toMatchObject({ entering: true, from: 0 });
    expect(texts(readingAt(play, 0))).toEqual(s.beats.a?.text);
    expect(showsSituation(play)).toBe(true);
  });
  it('とどまったときは、描写をもう一度は読ませない', () => {
    const play = playCard(startAs(paced('a'), character), card('talk'));
    expect(texts(readingAt(play, 0))).toEqual(['話した']);
    expect(readingAt(play, 0).next).toBeUndefined();
  });
  it('結果を飛ばしても、次のシーンの描写までは飛ばさない', () => {
    const s = paced('b');
    if (s.beats.b) delete s.beats.b.end;
    const play = playCard(startAs(s, character), card('push'));
    expect(texts(readingAt(play, 0))).toEqual(['押し通った']);
    expect(readingAt(play, 0).next).toBe(1);
    expect(readingAt(play, 1)).toMatchObject({ entering: true, from: 1 });
    expect(texts(readingAt(play, 1))).toEqual(s.beats.b?.text);
  });
  it('結末と戦闘のシーンで選ぶと、検査に掛かる', () => {
    expect(checkScenario(paced('a'), book)).toEqual([]);
    expect(checkScenario(paced('b'), book).map((p) => p.rule)).toEqual(['paced-scene']);
    const fought = structuredClone(cave);
    for (const b of Object.values(fought.beats)) if (b.battle) b.paced = true;
    expect(new Set(checkScenario(fought, realBook).map((p) => p.rule))).toEqual(
      new Set(['paced-scene']),
    );
  });
  it('結末と、選んでいないシーンの描写は、窓に出さない', () => {
    const end = playCard(startAs(paced('b'), character), card('push'));
    expect(readingAt(end, 0).next).toBeUndefined();
    expect(showsSituation(end)).toBe(false);
    const plain = startAs(scenario(), character);
    expect(readingAt(plain, 0).messages).toEqual([]);
    expect(showsSituation(plain)).toBe(false);
  });
});
