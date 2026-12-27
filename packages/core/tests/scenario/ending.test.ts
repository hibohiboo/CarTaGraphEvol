import { describe, expect, it } from 'vitest';
import caveJson from '../../../../scenarios/cave.json';
import wolvesJson from '../../../../scenarios/wolves.json';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { checkScenario } from '../../src/scenario/check.ts';
import { canReplay, clearsIn, endingsOf, isDone } from '../../src/scenario/ending.ts';
import { book } from '../cave.ts';

const wolves = parseScenario(wolvesJson);
const cave = parseScenario(caveJson);
const card = (scenario: string, beat: string) => ({
  scenario,
  beat,
  title: '',
  end: '',
  at: '',
  who: [],
});

describe('済んだ依頼（#211）', () => {
  it('終わる結末のカードがあれば済む。話が残る結末だけなら、また受けられる', () => {
    const fled = card('wolves', 'fled');
    expect(isDone(wolves, [fled, card('wolves', 'mourned')])).toBe(false);
    expect(isDone(wolves, [fled, card('wolves', 'won')])).toBe(true);
    expect([canReplay(wolves, 'fled'), canReplay(wolves, 'won')]).toEqual([true, false]);
  });
  it('カードは、終わる結末を先に、ほかは新しい順のまま並べる', () => {
    const cards = ['fled', 'won', 'saved'].map((b) => card('wolves', b));
    expect(endingsOf(wolves, cards).map((c) => c.beat)).toEqual(['won', 'fled', 'saved']);
  });
  it('人ごとに見る依頼（each。#218）は、パーティーのだれかが終えていれば済む', () => {
    const each = { ...wolves, each: true };
    const cards = [{ ...card('wolves', 'won'), who: ['a'] }];
    expect(isDone(each, cards, ['a'])).toBe(true);
    expect(isDone(each, cards, ['b'])).toBe(false);
    expect(endingsOf(each, cards, ['b'])).toEqual([]);
  });
  it('ほかの依頼のカードでは済まない', () => {
    expect(isDone(wolves, [card('escort', 'won')])).toBe(false);
    expect(endingsOf(wolves, [card('escort', 'won')])).toEqual([]);
  });
  it('何度でも受けられる依頼は、どの結末でも済まない', () => {
    expect(isDone(cave, [card('cave', 'victory')])).toBe(false);
    expect(canReplay(cave, 'victory')).toBe(true);
  });
  it('終えた依頼のカードに、話が残る結末は入れない。何度でも受けられる依頼でも同じ', () => {
    const cards = [
      card('wolves', 'fled'),
      card('wolves', 'won'),
      card('cave', 'again'),
      card('cave', 'victory'),
    ];
    expect(clearsIn([wolves, cave], cards).map((c) => c.beat)).toEqual(['won', 'victory']);
  });
  it('話が残る印を、結末でないシーンに付けたら知らせる', () => {
    const rulesOf = (s: typeof wolves) => checkScenario(s, book).map((p) => p.rule);
    const mid = structuredClone(wolves);
    Object.assign(mid.beats[mid.start] ?? {}, { open: true });
    expect(rulesOf(mid)).toContain('open-is-end');
    expect(rulesOf(wolves)).not.toContain('open-is-end');
  });
});
