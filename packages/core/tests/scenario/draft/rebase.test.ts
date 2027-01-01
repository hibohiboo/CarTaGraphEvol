import { describe, expect, it } from 'vitest';
import { scenario } from '@cartagraph/schema/tests/fixtures.ts';
import { rebaseScenario } from '../../../src/scenario/draft/rebase.ts';
import type { Beat, Scenario } from '../../../src/scenario/types.ts';
import { withBeat } from '../../../src/scenario/write.ts';

const beat = (title: string, more: Partial<Beat> = {}): Beat => ({
  title,
  text: [],
  sceneCards: [],
  byCard: {},
  byKind: {},
  ...more,
});
const start: Scenario = { ...scenario(), beats: { a: beat('a'), b: beat('b') } };
const none = { beats: [], head: false, restored: [] };
const fresh = { base: start, sent: [] };

describe('編集した所だけを、いまのシナリオに当て直す（#263）', () => {
  it('ほかのシーンや、同じシーンのほかの項目が変わっていても、両方残る', () => {
    const mine = withBeat(start, 'a', beat('a2'));
    const now = {
      ...withBeat(withBeat(start, 'a', beat('a', { aim: '目的' })), 'b', beat('b2')),
      summary: '変えた',
    };
    expect(rebaseScenario(fresh, mine, now)).toEqual({
      scenario: { ...now, beats: { a: beat('a2', { aim: '目的' }), b: beat('b2') } },
      conflicts: none,
    });
  });
  it('足したキーは、いちばん下ではなく、書いた所に並ぶ（#431）', () => {
    const { id, title, summary, kind, ...rest } = start;
    const mine = { id, title, summary, kind, gm: { outline: ['概要'] }, ...rest };
    const { scenario: merged } = rebaseScenario(fresh, mine, start);
    expect(Object.keys(merged)).toEqual(Object.keys(mine));
  });
  it('PR に送ったあとの書き足しは、その PR がマージされても、ぶつからない', () => {
    const sent = withBeat(withBeat(start, 'a', beat('送った')), 'c', beat('足した'));
    const later = withBeat(sent, 'a', beat('書き足した'));
    const { c: _, ...beats } = later.beats;
    const mine = { ...later, beats };
    expect(rebaseScenario({ base: start, sent: [sent] }, mine, sent)).toEqual({
      scenario: mine,
      conflicts: none,
    });
    // 送った内容を覚えていなければ、ほかの人の変更に見える
    expect(rebaseScenario(fresh, mine, sent).conflicts.beats).toEqual(['a']);
  });
  it('送った PR がマージされる前に、ほかの人が同じ所を変えても、編集は消えない', () => {
    const mine = withBeat(start, 'a', beat('送った'));
    const now = withBeat(start, 'a', beat('別の人'));
    expect(rebaseScenario({ base: start, sent: [mine] }, mine, now)).toEqual({
      scenario: mine,
      conflicts: { ...none, beats: ['a'] },
    });
  });
  it('同じ所が両方で変わっていれば、編集中の内容を優先して知らせる', () => {
    const mine = { ...withBeat(start, 'a', beat('私')), title: '私' };
    const now = { ...withBeat(start, 'a', beat('別の人')), title: '別の人' };
    expect(rebaseScenario(fresh, mine, now)).toEqual({
      scenario: mine,
      conflicts: { ...none, beats: ['a'], head: true },
    });
  });
  it('消したシーンは消える。ほかの人が直していれば、残して知らせる', () => {
    const mine = { ...start, beats: { a: beat('a') } };
    expect(rebaseScenario(fresh, mine, start).scenario).toEqual(mine);
    const now = withBeat(start, 'b', beat('b2'));
    expect(rebaseScenario(fresh, mine, now)).toEqual({
      scenario: now,
      conflicts: { ...none, restored: ['b'] },
    });
    // 逆に、直したシーンが元で消えていれば、足し直して知らせる
    const edited = withBeat(start, 'b', beat('b2'));
    expect(rebaseScenario(fresh, edited, mine)).toEqual({
      scenario: edited,
      conflicts: { ...none, beats: ['b'] },
    });
  });
});
