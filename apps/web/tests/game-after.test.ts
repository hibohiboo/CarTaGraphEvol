import { describe, expect, it } from 'vitest';
import { handItems } from '../src/components/hand.tsx';
import { currentBeat, playCard, startPlay, unfocus } from '@cartagraph/core/game/play.ts';
import { checkScenario } from '@cartagraph/core/scenario/check.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { book, character, scenario } from '@cartagraph/schema/tests/fixtures.ts';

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

const rules = (s: Scenario) => checkScenario(s, book).map((p) => p.rule);

describe('観察と判定の置き場所（#48）', () => {
  it('系統「観察」への応えは置かない', () => {
    const s = scenario();
    if (s.beats.a) s.beats.a.byKind.観察 = { text: [''], from: 'seed' };
    expect(rules(s)).toEqual(['observe-by-scene']);
  });
  it('判定は、場面の札の応えにだけ置く', () => {
    const s = scenario();
    const roll = { target: 7, failure: { text: [''], to: 'b', from: 'seed' as const } };
    if (s.beats.a) s.beats.a.byCard.talk = { text: [''], from: 'seed', roll };
    expect(rules(s)).toEqual(['roll-only-scene']);
  });
});

const look: Card = { id: 'look-here', name: '辺りを見る', kind: '観察', text: '' };
const a: Card = { id: 'thing-a', name: 'aを見る', kind: '観察', text: '' };
const b: Card = { id: 'thing-b', name: 'bを見る', kind: '観察', text: '' };
const looking = (): Scenario => {
  const s = scenario();
  s.beats.a?.sceneCards.push(
    { card: look, outcome: { text: ['見た'], from: 'seed' } },
    { card: a, outcome: { text: ['aだった'], from: 'seed' }, after: 'look-here' },
    { card: b, outcome: { text: ['bだった'], to: 'b', from: 'seed' }, after: 'look-here' },
  );
  return s;
};
const ids = (play: ReturnType<typeof startPlay>) =>
  handItems(currentBeat(play), [talk], play.tried, play.held, play.focus).map((x) =>
    x.type === 'card' ? `${x.card.id}${x.disabled ? '×' : ''}` : '白紙',
  );

describe('見る札を出したら、出てきた札にしぼる（#54）', () => {
  it('整ったシナリオは問題なし', () => {
    expect(checkScenario(looking(), book)).toEqual([]);
  });
  it('見る札を出すと、出てきた札と白紙の札だけになる', () => {
    const play = playCard(startPlay(looking(), character), look);
    expect(play.focus).toBe('look-here');
    expect(ids(play)).toEqual(['thing-a', 'thing-b', '白紙']);
  });
  it('しぼった中の札でとどまると、しぼったまま。出した札はもう出せない', () => {
    const play = playCard(playCard(startPlay(looking(), character), look), a);
    expect(play.focus).toBe('look-here');
    expect(ids(play)).toEqual(['thing-a×', 'thing-b', '白紙']);
  });
  it('ほかの札に戻ると、いつもの手札。見る札はもう出せない', () => {
    const play = unfocus(playCard(startPlay(looking(), character), look));
    expect(ids(play)).toEqual(['go', 'look-here×', 'thing-a', 'thing-b', 'talk', '白紙']);
  });
  it('場面を移ると、しぼりは外れる', () => {
    const play = playCard(playCard(startPlay(looking(), character), look), b);
    expect(play.beatId).toBe('b');
    expect(play.focus).toBeUndefined();
  });
});
