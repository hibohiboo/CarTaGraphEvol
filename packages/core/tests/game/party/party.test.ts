import { describe, expect, it } from 'vitest';
import {
  fitsParty,
  partyLabel,
  partyProblems,
  partyRangeOf,
} from '../../../src/game/party/party.ts';
import type { Scenario } from '../../../src/scenario/types.ts';

const scenario = (party?: Scenario['party']): Scenario => ({
  id: 's',
  title: 'て',
  summary: 'て',
  kind: 'exam',
  start: 'a',
  beats: {},
  ...(party ? { party } : {}),
});

describe('パーティーの人数（#147）', () => {
  it('書いていないシナリオは1人固定', () => {
    expect(partyRangeOf(scenario())).toEqual({ min: 1, max: 1 });
    expect(fitsParty(scenario(), 1)).toBe(true);
    expect(fitsParty(scenario(), 2)).toBe(false);
  });
  it('幅のあるシナリオは、その幅の人数で遊べる', () => {
    const s = scenario({ min: 2, max: 4 });
    expect([1, 2, 4, 5].map((n) => fitsParty(s, n))).toEqual([false, true, true, false]);
  });
  it('見せ方は、固定なら「n人」、幅があれば「m〜n人」', () => {
    expect(partyLabel({ min: 3, max: 3 })).toBe('3人');
    expect(partyLabel({ min: 2, max: 4 })).toBe('2〜4人');
  });
  it('min が max より大きいか、max が4人を超えると、検査で止める', () => {
    expect(partyProblems(scenario({ min: 2, max: 4 }))).toEqual([]);
    expect(partyProblems(scenario({ min: 3, max: 2 }))).toHaveLength(1);
    expect(partyProblems(scenario({ min: 1, max: 5 }))).toHaveLength(1);
  });
});
