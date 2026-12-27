import { describe, expect, test } from 'vitest';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { scenario } from '@cartagraph/schema/tests/fixtures.ts';
import {
  draftNoteOf,
  isOutdated,
  loadScenarioDraft,
  saveScenarioDraft,
} from '../../../../src/features/write/draft/scenario-draft.ts';
import { fakeStorage } from '../../../lib/fake-storage.ts';

const stored = fakeStorage();
const titled = (title: string, id = 's'): Scenario => ({ ...scenario(), id, title });
const [now, after] = [titled('前'), titled('後')];

describe('直しかけのシナリオ（#258）', () => {
  test('シナリオごとに残す。直したところが無くなれば、消す', () => {
    const other = titled('別', 'other');
    saveScenarioDraft({ before: now, after });
    saveScenarioDraft({ before: other, after: { ...other, title: '別の後' } });
    expect(loadScenarioDraft(now, [now, other])).toEqual({ before: now, after });
    saveScenarioDraft({ before: now, after: now });
    expect(loadScenarioDraft(now, [now, other])).toBeUndefined();
    expect(loadScenarioDraft(other, [now, other])?.after.title).toBe('別の後');
  });
  test('マージされて同じになったら、直しかけとみない。コピーは、同じ id のシナリオができたら', () => {
    saveScenarioDraft({ before: now, after });
    expect(loadScenarioDraft(after, [after])).toBeUndefined();
    // そのあと main がまた変わっても、出てこない
    expect(loadScenarioDraft(now, [now])).toBeUndefined();
    const copy = titled('写し', 'copy');
    saveScenarioDraft({ before: now, after: copy });
    expect(loadScenarioDraft(now, [now])?.after).toEqual(copy);
    expect(loadScenarioDraft(now, [now, copy])).toBeUndefined();
  });
  test('直しているあいだに元のシナリオが変わっても残り、変わったことが分かる', () => {
    saveScenarioDraft({ before: now, after });
    const changed = titled('main で変えた');
    const draft = loadScenarioDraft(changed, [changed]);
    expect(draft?.after).toEqual(after);
    expect(isOutdated({ before: now, after }, changed)).toBe(true);
    expect(isOutdated({ before: now, after }, titled('前'))).toBe(false);
  });
  test('コピーは、元のシナリオが変わっても PR にでき、選ぶ所に名前が出る', () => {
    const draft = { before: now, after: titled('写し', 'copy') };
    expect(isOutdated(draft, titled('main で変えた'))).toBe(false);
    expect(draftNoteOf(draft)).toBe('直しかけ（コピー「写し」）');
    expect(draftNoteOf({ before: now, after })).toBe('直しかけ');
  });
  test('並びだけの違いなら、マージされて同じになったとみる', () => {
    saveScenarioDraft({ before: now, after });
    const first = { beats: after.beats };
    const reordered: Scenario = { ...first, ...after };
    expect(loadScenarioDraft(reordered, [reordered])).toBeUndefined();
  });
  test('壊れていれば、無かったことにする', () => {
    for (const bad of ['{', '1', '{"s":{"before":1}}', '{"s":null}']) {
      stored.set('cartagraph.scenarioDrafts', bad);
      expect(loadScenarioDraft(now, [now])).toBeUndefined();
    }
  });
});
