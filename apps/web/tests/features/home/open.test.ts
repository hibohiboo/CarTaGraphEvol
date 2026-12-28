import { describe, expect, it } from 'vitest';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { campaignOf } from '../../../src/features/home/open.ts';
import { gmMode } from '../../../src/lib/mode-store.ts';
import { fakeStorage } from '../../lib/fake-storage.ts';

const story = (id: string, more: Partial<Scenario>): Scenario => ({
  id,
  title: id,
  summary: '',
  kind: 'hunt',
  start: 'a',
  beats: { a: { title: '', text: [], sceneCards: [], byCard: {}, byKind: {}, end: true } },
  each: true,
  ...more,
});
const all = [
  story('one', {}),
  story('two', { follows: 'one' }),
  story('three', { follows: 'two' }),
  story('old', { hidden: true }),
];
const done = (scenario: string, who: string) => ({
  scenario,
  beat: 'a',
  title: scenario,
  end: '',
  at: '2026-12-28',
  who: [who],
});
const shown = (who: string, ...endings: ReturnType<typeof done>[]) =>
  campaignOf(all, [who], endings).map((s) => s.id);

describe('納屋裏に出る話（#230）', () => {
  fakeStorage();
  it('前の話を終えた人にだけ、次の話が出る', () => {
    expect(shown('rio')).toEqual(['one']);
    expect(shown('rio', done('one', 'rio'))).toEqual(['one', 'two']);
    expect(shown('mio', done('one', 'rio'))).toEqual(['one']);
  });
  it('前の話の id を書き間違えると、だれにも出ない', () => {
    expect(campaignOf([story('two', { follows: 'oen' })], ['rio'], [done('one', 'rio')])).toEqual(
      [],
    );
  });
  it('GM モードなら、終えていなくても出る', () => {
    gmMode.save(true);
    expect(shown('rio')).toEqual(['one', 'two', 'three']);
  });
});
