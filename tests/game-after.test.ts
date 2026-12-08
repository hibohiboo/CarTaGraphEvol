import { describe, expect, it } from 'vitest';
import { handItems } from '../src/components/hand.tsx';
import { currentBeat, playCard, startPlay } from '../src/domain/game/play.ts';
import { checkScenario } from '../src/domain/scenario/check.ts';
import type { Card } from '../src/domain/card/types.ts';
import type { Scenario } from '../src/domain/scenario/types.ts';
import { book, character, scenario } from './fixtures.ts';

const plan: Card = { id: 'plan', name: '作戦どおりに', kind: '知恵', text: '' };
const talk = book.cards.talk;
if (!talk) throw new Error('talk');

/** 話す（とどまる）と、「作戦どおりに」が出てくるシナリオ（#44） */
function withPlan(): Scenario {
  const s = scenario();
  s.beats.a?.sceneCards.push({
    card: plan,
    outcome: { text: ['うまくいった'], to: 'b', from: 'seed' },
    after: 'talk',
  });
  return s;
}
const sceneIds = (s: Scenario, tried: string[]) =>
  handItems(currentBeat(startPlay(s, character)), [], tried).flatMap((x) =>
    x.type === 'card' ? [x.card.id] : [],
  );

describe('あとから出てくる場面の札（#44）', () => {
  it('整ったシナリオは問題なし', () => {
    expect(checkScenario(withPlan(), book)).toEqual([]);
  });
  it('after の札を出すまでは出てこず、出しても応えない', () => {
    expect(sceneIds(withPlan(), [])).toEqual(['go']);
    expect(playCard(startPlay(withPlan(), character), plan).beatId).toBe('a');
  });
  it('after の札を出してとどまると出てきて、出せる', () => {
    const play = playCard(startPlay(withPlan(), character), talk);
    expect(play.beatId).toBe('a');
    expect(sceneIds(withPlan(), play.tried)).toEqual(['go', 'plan']);
    expect(playCard(play, plan).beatId).toBe('b');
  });
  it('after の札が、この場面でとどまる札でなければ止まる', () => {
    const s = withPlan();
    const c = s.beats.a?.sceneCards[1];
    if (c) c.after = 'push';
    expect(checkScenario(s, book).map((p) => p.rule)).toEqual(['after-stays']);
  });
  it('あとから出てくる札だけでは、先へ進める札にならない', () => {
    const s = withPlan();
    if (s.beats.a) s.beats.a.sceneCards = s.beats.a.sceneCards.slice(1);
    expect(checkScenario(s, book).map((p) => p.rule)).toEqual(['can-advance']);
  });
});
