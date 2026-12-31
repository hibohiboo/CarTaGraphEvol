import { describe, expect, test } from 'vitest';
import { book } from '@cartagraph/schema/tests/fixtures.ts';
import type { Character, Joined } from '../../src/card/types.ts';
import type { Ending } from '../../src/roster/memories.ts';
import {
  addTo,
  canJoin,
  childrenIn,
  playerIn,
  playAs,
  leaderOf,
  decideFinds,
  EMPTY_ROSTER,
  joinRoster,
  keepKeepsakes,
  partyOf,
  removeAt,
  roleOf,
  toggleMember,
  withFace,
  bury,
  fileEnding,
  holdFinds,
  finishAdventure,
  withIds,
} from '../../src/roster/roster.ts';

const ch = (name: string): Character => ({ name, origin: 'port', job: 'sword' });
const a = ch('アル');
const b = ch('ベル');
const c = ch('シオ');
const d = ch('ダン');
const five = [a, b, c, d, ch('エマ')].reduce(addTo, EMPTY_ROSTER);

describe('冒険者の名簿とパーティー（#132・#147）', () => {
  test('空の名簿には、リーダーがいない', () => {
    expect(leaderOf(EMPTY_ROSTER)).toBeUndefined();
  });
  test('登録すると、空きがあればパーティーに入る。5人目からは控え', () => {
    expect(five.party).toEqual([0, 1, 2, 3]);
    expect(partyOf(five)).toEqual([a, b, c, d]);
    expect(leaderOf(five)).toBe(a);
  });
  test('パーティーは4人まで。外せば、控えを入れられる', () => {
    expect(canJoin(five, 4)).toBe(false);
    expect(toggleMember(five, 4)).toBe(five);
    const out = toggleMember(five, 1);
    expect(out.party).toEqual([0, 2, 3]);
    expect(toggleMember(out, 4).party).toEqual([0, 2, 3, 4]);
  });
  test('顔を変えると、その冒険者だけが変わる（#193）', () => {
    const r = withFace(five, 1, 'woman');
    expect(r.list.map((x) => x.face)).toEqual([
      undefined,
      'woman',
      undefined,
      undefined,
      undefined,
    ]);
    expect(r.party).toEqual(five.party);
  });
  test('最後の1人は、パーティーから外さない', () => {
    const one = addTo(EMPTY_ROSTER, ch('アル'));
    expect(toggleMember(one, 0)).toBe(one);
  });
  test('リーダーを名簿から外すと、次の人がリーダーになり、位置を付け直す', () => {
    const r = removeAt({ list: [a, b, c], party: [1, 2] }, 1);
    expect(r).toEqual({ list: [a, c], party: [1] });
    expect(leaderOf(r)).toBe(c);
  });
  test('控えやリーダーでない人も外せる。リーダーは替わらない（#195）', () => {
    expect(removeAt({ list: [a, b, c], party: [2, 0] }, 1)).toEqual({
      list: [a, c],
      party: [1, 0],
    });
    expect(removeAt({ list: [a, b, c], party: [2, 0] }, 0)).toEqual({ list: [b, c], party: [1] });
  });
  test('役目は、先頭がリーダー、ほかはパーティー、入っていなければ控え', () => {
    const r = { list: [a, b, c], party: [1, 0] };
    expect([0, 1, 2].map((i) => roleOf(r, i))).toEqual(['パーティー', 'リーダー', '控え']);
  });
  test('パーティーの最後の1人を外すと、名簿の最初の冒険者が入る。名簿が空なら空', () => {
    expect(removeAt({ list: [a, b], party: [1] }, 1)).toEqual({
      list: [a],
      party: [0],
    });
    expect(removeAt({ list: [a], party: [0] }, 0)).toEqual(EMPTY_ROSTER);
  });
});

describe('シナリオの仲間を名簿に登録する（#147）', () => {
  const mina: Joined = {
    name: 'ミナ',
    text: '',
    from: '洞窟',
    adventurer: { origin: 'port', hp: 3, mp: 0, speed: 6, cards: [], acts: ['hit'] },
  };
  test('パーティーに空きがあれば入り、無ければ控えになる', () => {
    const two = joinRoster([a, b].reduce(addTo, EMPTY_ROSTER), [mina]);
    expect(partyOf(two)).toEqual([a, b, mina]);
    const full = joinRoster([a, b, c, d].reduce(addTo, EMPTY_ROSTER), [mina]);
    expect(full.list).toHaveLength(5);
    expect(partyOf(full)).toEqual([a, b, c, d]);
  });
  test('もう登録している仲間は重ねず、同じ名簿を返す', () => {
    const once = joinRoster([a].reduce(addTo, EMPTY_ROSTER), [mina]);
    expect(joinRoster(once, [mina])).toBe(once);
  });
});

describe('特徴を付ける（#161）', () => {
  const big = { id: 'big', name: '大柄', kind: '力わざ', text: '' } as const;
  const small = { ...big, id: 'small' };
  const ending = (run: string, kept: Ending['kept'] = {}): Ending => ({
    run,
    scenario: 's',
    beat: 'b',
    title: '納屋裏',
    end: '',
    trail: [],
    members: [{ ...a, id: 'a' }],
    deadIds: [],
    offers: [{ by: 0, name: 'a', cards: [big, small] }],
    grants: [],
    keepings: [{ by: 0, name: 'a', cards: [{ id: 'k', name: '竜払い', text: '' }] }],
    kept,
  });
  const start = addTo(EMPTY_ROSTER, { ...a, id: 'a' });
  test('思い出のカードは、選ばなくても残り、重ならない（#222）', () => {
    const next = keepKeepsakes(start, ending('r1'));
    expect(next.list[0]?.keepsakes?.map((k) => k.name)).toEqual(['竜払い']);
    expect(next.list[0]?.features).toBeUndefined();
    expect(keepKeepsakes(next, ending('r2'))).toBe(next);
  });
  test('結末で決めていないカードを、1回だけ持たせる。もう決めていれば足さない（#220）', () => {
    const held = holdFinds(start, ending('r1'));
    expect(held.list[0]?.finds).toEqual([{ id: 'r1:a', title: '納屋裏', cards: [big, small] }]);
    expect(holdFinds(held, ending('r1'))).toBe(held);
    expect(holdFinds(held, ending('r2'))).toBe(held);
    expect(holdFinds(start, ending('r1', { 0: [] }))).toBe(start);
  });
  test('選んだカードだけがデッキに入り、見せたカードはもう選べない。見せていないカードは残る（#220）', () => {
    const held = holdFinds(start, ending('r1'));
    expect(decideFinds(held, 'a', [big, small], [big]).list[0]).toEqual({
      ...start.list[0],
      features: [big],
    });
    const next = decideFinds(held, 'a', [big], []).list[0];
    expect(next?.features).toBeUndefined();
    expect(next?.finds).toEqual([{ id: 'r1:a', title: '納屋裏', cards: [small] }]);
    expect(decideFinds(held, 'nobody', [big], [big])).toBe(held);
  });
});

const who = (id: string) => ({ id, name: id, origin: 'o', job: 'j' });

describe('旅の終わり（#209）', () => {
  const last = { title: '狼退治', end: '帰らぬ人', at: '2026-12-24' };
  const r = { list: [who('a'), who('b'), who('c')], party: [0, 2] };
  test('名簿とパーティーから抜けて、移る。残りの人の位置は付け直す', () => {
    const next = bury(r, ['a'], last);
    expect(next.list.map((x) => x.id)).toEqual(['b', 'c']);
    expect(next.party).toEqual([1]);
    expect(next.gone).toEqual([{ character: who('a'), ...last }]);
  });
  test('何人も亡くなったら、パーティーの順に並べる', () => {
    const next = bury(r, ['a', 'c'], last);
    expect(next.gone?.map((g) => g.character.id)).toEqual(['a', 'c']);
  });
  test('もう移した人は重ねない。名簿を変えても残る', () => {
    const next = bury(r, ['a'], last);
    expect(bury(next, ['a'], last)).toBe(next);
    expect(addTo(removeAt(next, 0), who('d')).gone).toEqual(next.gone);
  });
});

describe('冒険を終える（#358）', () => {
  const start = { list: [who('a'), who('b')], party: [0, 1] };
  const keepsake = { id: 'k', name: '竜払い', text: '' };
  const find = { id: 'big', name: '大柄', kind: '力わざ', text: '' } as const;
  const ending: Ending = {
    run: 'r1',
    scenario: 's',
    beat: 'end',
    title: '狼退治',
    end: '帰らぬ人',
    trail: [],
    members: start.list,
    deadIds: ['a'],
    offers: [{ by: 1, name: 'b', cards: [find] }],
    grants: [],
    keepings: [{ by: 0, name: 'a', cards: [keepsake] }],
    kept: {},
  };
  test('話の中で選んだ特徴は、聞かずにデッキへ入り、もう一度知らせても重ならない（#372）', () => {
    const given = { ...ending, offers: [], grants: [{ by: 1, name: 'b', cards: [find] }] };
    const next = finishAdventure(start, given, '2026-12-30', false, book);
    expect(next.list.map((x) => [x.id, x.features, x.finds])).toEqual([['b', [find], undefined]]);
    expect(finishAdventure(next, given, '2026-12-30', false, book)).toBe(next);
  });
  test('依頼を済ませ、亡くなった人は思い出のカードを持って旅の終わりへ移り、残った人はカードを預かる', () => {
    const next = finishAdventure(start, ending, '2026-12-24', false, book);
    expect(next.endings?.map((e) => [e.beat, e.who])).toEqual([['end', ['a', 'b']]]);
    expect(next.gone?.[0]).toMatchObject({
      character: { id: 'a', keepsakes: [keepsake] },
      end: '帰らぬ人',
    });
    expect(next.list.map((x) => [x.id, x.finds?.[0]?.cards])).toEqual([['b', [find]]]);
  });
  test('試したときは、依頼を済ませず、亡くなっても名簿に残る（#211・#259）', () => {
    const next = finishAdventure(start, ending, '2026-12-24', true, book);
    expect(next.endings).toBeUndefined();
    expect(next.gone).toBeUndefined();
    expect(next.list.map((x) => x.id)).toEqual(['a', 'b']);
    expect(next.list[0]?.keepsakes).toHaveLength(1);
  });
});

test('結末カード（#211）は1枚ずつ残り、名簿が空になっても消えない', () => {
  const card = {
    scenario: 's',
    beat: 'won',
    title: '狼退治',
    end: '退治',
    at: '2026-12-24',
    who: ['a'],
  };
  const one = fileEnding({ list: [a], party: [0] }, card);
  expect(fileEnding(one, { ...card, at: '2026-12-25' })).toBe(one);
  const two = fileEnding(one, { ...card, beat: 'fled' });
  expect(removeAt(two, 0)).toEqual({
    list: [],
    party: [],
    endings: [{ ...card, beat: 'fled' }, card],
  });
});

test('同じ結末に別の人も着いたら、結末カードに書き足す（#211）', () => {
  const card = {
    scenario: 's',
    beat: 'won',
    title: '',
    end: '',
    at: '2026-12-24',
    who: ['a', 'b'],
  };
  const one = fileEnding({ list: [a], party: [0] }, card);
  const more = fileEnding(one, { ...card, at: '2026-12-25', who: ['b', 'c'] });
  expect(more.endings).toEqual([{ ...card, who: ['a', 'b', 'c'] }]);
  expect(fileEnding(more, { ...card, who: ['c'] })).toBe(more);
});

describe('納屋裏で遊ぶ子供（#265）', () => {
  const rio: Character = { name: 'リオ' };
  const mio: Character = { name: 'ミオ' };
  const mixed = [a, rio, mio].reduce(addTo, EMPTY_ROSTER);
  test('納屋裏に並ぶのは、生まれも職業も持たない子供だけ', () => {
    expect(childrenIn(mixed)).toEqual([1, 2]);
    expect(playerIn(addTo(EMPTY_ROSTER, a))).toBeUndefined();
  });
  test('遊ぶのはリーダーの子供。リーダーが子供でなければ、最後に始めた子供', () => {
    expect(playerIn(mixed)).toBe(2);
    expect(playerIn(playAs(mixed, 1))).toBe(1);
  });
});

describe('冒険者の番号（#205）', () => {
  test('番号の無い人にだけ付ける。みな付いていれば、同じ名簿を返す', () => {
    const r = [ch('リオ'), { ...ch('ミオ'), id: 'y' }].reduce(addTo, EMPTY_ROSTER);
    const named = withIds(r, () => 'new');
    expect(named.list.map((x) => x.id)).toEqual(['new', 'y']);
    expect(withIds(named, () => 'other')).toBe(named);
  });
});
