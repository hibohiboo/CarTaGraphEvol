import { describe, expect, test } from 'vitest';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { scenario } from '@cartagraph/schema/tests/fixtures.ts';
import {
  addSent,
  conflictNotesOf,
  discardScenarioDraft,
  draftNoteOf,
  loadScenarioDraft,
  saveScenarioDraft,
  settleDrafts,
} from '../../../../src/features/write/draft/scenario-draft.ts';
import { fakeStorage } from '../../../lib/fake-storage.ts';

const stored = fakeStorage();
const titled = (title: string, id = 's'): Scenario => ({ ...scenario(), id, title });
const [now, after] = [titled('前'), titled('後')];
const other = titled('別', 'other');

describe('編集中のシナリオ（#258）', () => {
  test('シナリオごとに残す。編集した所が無くなるか、破棄すれば、消す', () => {
    saveScenarioDraft(now, after);
    saveScenarioDraft(other, { ...other, title: '別の後' });
    expect(loadScenarioDraft('s')).toMatchObject({ before: now, after });
    saveScenarioDraft(now, now);
    expect(loadScenarioDraft('s')).toBeUndefined();
    expect(loadScenarioDraft('other')?.after.title).toBe('別の後');
    discardScenarioDraft('other');
    expect(loadScenarioDraft('other')).toBeUndefined();
  });
  test('マージされて同じになったら消える。並びだけの違いは、同じとみる', () => {
    const first = { beats: after.beats };
    for (const merged of [after, { ...first, ...after }]) {
      saveScenarioDraft(now, after);
      settleDrafts([merged]);
      expect(loadScenarioDraft('s')).toBeUndefined();
    }
  });
  test('壊れていれば、無かったことにする', () => {
    for (const bad of ['{', '1', '{"s":{"before":1}}', '{"s":null}']) {
      stored.set('cartagraph.scenarioDrafts', bad);
      settleDrafts([now]);
      expect(loadScenarioDraft('s')).toBeUndefined();
    }
  });
});

describe('PR を送ったあとの書き足し（#263）', () => {
  test('その PR がマージされたら、書き足した分だけが編集中になる', () => {
    saveScenarioDraft(now, after);
    addSent('s', after);
    const later = { ...after, title: '書き足し' };
    saveScenarioDraft(now, later);
    settleDrafts([after]);
    const draft = loadScenarioDraft('s');
    expect(draft).toMatchObject({ before: after, after: later });
    expect(draft && conflictNotesOf(draft)).toEqual([]);
  });
  test('コピーは、マージされたら新しいシナリオのほうが編集中になり、元は空く', () => {
    const copy = titled('写し', 'copy');
    saveScenarioDraft(now, copy);
    expect(draftNoteOf(loadScenarioDraft('s'))).toBe('編集中（コピー「写し」）');
    addSent('s', copy);
    const later = { ...copy, title: '写しの続き' };
    saveScenarioDraft(now, later);
    // マージされる前は、元が変わってもそのまま
    settleDrafts([titled('main で変えた')]);
    expect(loadScenarioDraft('s')?.after).toEqual(later);
    settleDrafts([now, copy]);
    expect(loadScenarioDraft('s')).toBeUndefined();
    expect(loadScenarioDraft('copy')).toMatchObject({ before: copy, after: later });
    expect(draftNoteOf(loadScenarioDraft('copy'))).toBe('編集中');
  });
  test('送った覚えの無いコピーは、同じ id の別のシナリオと混ぜない', () => {
    const copy = titled('写し', 'copy');
    saveScenarioDraft(now, copy);
    settleDrafts([now, titled('別の人の', 'copy')]);
    expect(loadScenarioDraft('s')?.after).toEqual(copy);
  });
  test('同じ所が元でも変わっていたら、開き直しても知らせ、元と同じに戻せば知らせない', () => {
    saveScenarioDraft(now, after);
    const changed = titled('main で変えた');
    settleDrafts([changed]);
    settleDrafts([changed]);
    const draft = loadScenarioDraft('s');
    expect(draft).toMatchObject({ before: changed, after });
    expect(draft && conflictNotesOf(draft)[0]).toMatch(/^依頼の説明は、/);
    expect(draft && conflictNotesOf({ ...draft, after: changed })).toEqual([]);
  });
  test('GM 向けの欄が重なったときは、依頼の説明とは呼ばない（#431）', () => {
    saveScenarioDraft(now, { ...now, gm: { outline: ['自分の概要'] } });
    settleDrafts([{ ...now, gm: { outline: ['main の概要'] } }]);
    const draft = loadScenarioDraft('s');
    expect(draft && conflictNotesOf(draft)[0]).toMatch(/^GM向けは、/);
  });
  test('重なった所を PR にしてマージされたら、もう知らせない', () => {
    saveScenarioDraft(now, after);
    const changed = titled('main で変えた');
    settleDrafts([changed]);
    addSent('s', after);
    saveScenarioDraft(changed, { ...after, title: '書き足し' });
    settleDrafts([after]);
    const draft = loadScenarioDraft('s');
    expect(draft?.after.title).toBe('書き足し');
    expect(draft && conflictNotesOf(draft)).toEqual([]);
  });
  test('消したシーンが元で変わっていて残ったら、知らせる', () => {
    const [id = '', beat] = Object.entries(now.beats)[0] ?? [];
    saveScenarioDraft(now, { ...after, beats: {} });
    settleDrafts([
      { ...now, beats: beat ? { ...now.beats, [id]: { ...beat, title: '変えた' } } : {} },
    ]);
    const draft = loadScenarioDraft('s');
    expect(draft && conflictNotesOf(draft)).toEqual([
      'シーン「変えた」は、元のシナリオで変わっていたので、消さずに残しています',
    ]);
  });
});
