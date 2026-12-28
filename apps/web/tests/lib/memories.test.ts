import { describe, expect, test } from 'vitest';
import {
  isNearFull,
  memoriesOf,
  newestFirst,
  shareText,
  sizeText,
  type Ending,
} from '../../src/lib/memories.ts';
import { addTo, EMPTY_ROSTER, withIds } from '../../src/lib/roster.ts';

const card = (id: string) => ({ id, name: id, kind: '力わざ', text: '' }) as const;
const who = (name: string, id?: string) => ({ name, origin: 'o', job: 'j', ...(id ? { id } : {}) });
const ending: Ending = {
  run: 'r1',
  title: '狼退治',
  end: '逃げ帰る',
  trail: [],
  members: [who('リオ', 'x'), who('ミオ', 'y')],
  deadIds: [],
  scenario: 's',
  beat: 'b',
  offers: [{ by: 0, name: 'リオ', cards: [card('a'), card('b')] }],
  keepings: [],
  kept: { 0: [card('b')] },
};

const ids = (e: Ending) => memoriesOf(e, '').map((m) => m.id);
const at = (t: string) => memoriesOf(ending, t).slice(0, 1);

describe('冒険の記憶（#205）', () => {
  test('行った全員に残し、カードはその人のものだけを、加えたものと加えなかったものに分ける', () => {
    const [rio, mio] = memoriesOf(ending, '2026-12-24');
    expect(rio).toMatchObject({ who: 'x', kept: [card('b')], left: [card('a')] });
    expect(mio).toMatchObject({ who: 'y', title: '狼退治', end: '逃げ帰る', kept: [], left: [] });
  });
  test('まだ決めていなければ、加えたとも加えなかったとも書かない（#220）', () => {
    expect(memoriesOf({ ...ending, kept: {} }, '')[0]).toMatchObject({ kept: [], left: [] });
    expect(memoriesOf({ ...ending, kept: { 0: [] } }, '')[0]?.left).toHaveLength(2);
  });
  test('同じ回なら同じ id になり、遊び直すと別の id になる', () => {
    expect(ids({ ...ending, kept: {} })).toEqual(ids(ending));
    expect(ids({ ...ending, run: 'r2' })).not.toEqual(ids(ending));
  });
  test('新しい冒険から順に並べる', () => {
    const list = newestFirst([...at('2026-12-01'), ...at('2027-01-01'), ...at('2026-12-24')]);
    expect(list.map((m) => m.at)).toEqual(['2027-01-01', '2026-12-24', '2026-12-01']);
  });
});

describe('保存できる量（#205）', () => {
  test('7割から、残りが少ないとみる。調べられなければ、知らせない', () => {
    expect(isNearFull({ usage: 69, quota: 100 })).toBe(false);
    expect(isNearFull({ usage: 70, quota: 100 })).toBe(true);
    expect(isNearFull(undefined)).toBe(false);
  });
  test('量と割合を、読みやすい形にする', () => {
    expect([10_737_418_240, 1_234_567, 300].map(sizeText)).toEqual(['10.7GB', '1.2MB', '1MB未満']);
    expect(shareText({ usage: 1, quota: 1000 })).toBe('1%未満');
    expect(shareText({ usage: 725, quota: 1000 })).toBe('72%');
  });
});

describe('冒険者の番号（#205）', () => {
  test('番号の無い人にだけ付ける。みな付いていれば、同じ名簿を返す', () => {
    const r = [who('リオ'), who('ミオ', 'y')].reduce(addTo, EMPTY_ROSTER);
    const named = withIds(r, () => 'new');
    expect(named.list.map((c) => c.id)).toEqual(['new', 'y']);
    expect(withIds(named, () => 'other')).toBe(named);
  });
});
