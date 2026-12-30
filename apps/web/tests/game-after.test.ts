import { describe, expect, it } from 'vitest';
import { startAs } from '@cartagraph/core/tests/start.ts';
import { handItems } from '../src/components/hand/hand.tsx';
import { currentBeat, type Play } from '@cartagraph/core/game/play.ts';
import { unfocus } from '@cartagraph/core/game/progress/declare.ts';
import { playCard } from '@cartagraph/core/game/progress/card.ts';
import { checkScenario } from '@cartagraph/core/scenario/check.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { book, character, scenario } from '@cartagraph/schema/tests/fixtures.ts';

const plan: Card = { id: 'plan', name: '作戦どおりに', kind: '知恵', text: '' };
const talk = book.cards.talk;
if (!talk) throw new Error('talk');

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
  handItems(currentBeat(startAs(s, character)), [], tried).flatMap((x) =>
    x.type === 'card' ? [x.card.id] : [],
  );

describe('あとから出てくる行動カード（#44）', () => {
  it('整ったシナリオは問題なし', () => {
    expect(checkScenario(withPlan(), book)).toEqual([]);
  });
  it('after のカードを出すまでは出てこず、出しても応じない', () => {
    expect(sceneIds(withPlan(), [])).toEqual(['go']);
    expect(playCard(startAs(withPlan(), character), plan).beatId).toBe('a');
  });
  it('after のカードを出してとどまると出てきて、出せる', () => {
    const play = playCard(startAs(withPlan(), character), talk);
    expect(play.beatId).toBe('a');
    expect(sceneIds(withPlan(), play.tried)).toEqual(['go', 'plan']);
    expect(playCard(play, plan).beatId).toBe('b');
  });
  it('after のカードが、このシーンでとどまるカードでなければ止まる', () => {
    const s = withPlan();
    const c = s.beats.a?.sceneCards[1];
    if (c) c.after = 'push';
    expect(checkScenario(s, book).map((p) => p.rule)).toEqual(['after-stays']);
  });
  it('あとから出てくるカードだけでは、先へ進めるカードにならない', () => {
    const s = withPlan();
    if (s.beats.a) s.beats.a.sceneCards = s.beats.a.sceneCards.slice(1);
    expect(checkScenario(s, book).map((p) => p.rule)).toEqual(['can-advance']);
  });
});

const rules = (s: Scenario) => checkScenario(s, book).map((p) => p.rule);

describe('観察と判定の置き場所（#48）', () => {
  it('種類「観察」に応じた結果は置かない', () => {
    const s = scenario();
    if (s.beats.a) s.beats.a.byKind.観察 = { text: [''], from: 'seed' };
    expect(rules(s)).toEqual(['observe-by-scene']);
  });
  it('判定は、行動カードの結果にだけ置く', () => {
    const s = scenario();
    const roll = {
      kind: '話術' as const,
      target: 7,
      failure: { text: [''], to: 'b', from: 'seed' as const },
    };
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
const ids = (play: Play) =>
  handItems(currentBeat(play), [talk], play.tried, play.held, play.focus).map((x) =>
    x.type === 'card' ? x.card.id : '白紙',
  );

describe('見るカードを出したら、出てきたカードにしぼる（#54）', () => {
  it('整ったシナリオは問題なし', () => {
    expect(checkScenario(looking(), book)).toEqual([]);
  });
  it('見るカードを出すと、出てきたカードと白紙のカードだけになる', () => {
    const play = playCard(startAs(looking(), character), look);
    expect(play.focus).toBe('look-here');
    expect(ids(play)).toEqual(['thing-a', 'thing-b', '白紙']);
  });
  it('しぼった中のカードでとどまると、しぼったまま。出したカードは並ばない（#74）', () => {
    const play = playCard(playCard(startAs(looking(), character), look), a);
    expect(play.focus).toBe('look-here');
    expect(ids(play)).toEqual(['thing-b', '白紙']);
  });
  it('出てきたカードを出し切ると、いつもの手札に戻る（#296）', () => {
    const s = looking();
    const last = s.beats.a?.sceneCards.find((c) => c.card.id === 'thing-b');
    if (last) last.outcome = { text: ['bだった'], from: 'seed' };
    const play = playCard(playCard(playCard(startAs(s, character), look), a), b);
    expect(play.beatId).toBe('a');
    expect(play.focus).toBeUndefined();
    expect(ids(play)).toEqual(['go', 'talk', '白紙']);
  });
  it('ほかのカードに戻ると、いつもの手札。出した見るカードは並ばない', () => {
    const play = unfocus(playCard(startAs(looking(), character), look));
    expect(ids(play)).toEqual(['go', 'thing-a', 'thing-b', 'talk', '白紙']);
  });
  it('シーンを移ると、しぼりは外れる', () => {
    const play = playCard(playCard(startAs(looking(), character), look), b);
    expect(play.beatId).toBe('b');
    expect(play.focus).toBeUndefined();
  });
});
