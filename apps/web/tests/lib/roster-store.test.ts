import { describe, expect, test } from 'vitest';
import { book } from '../../src/app/data.ts';
import { loadCast, loadRoster, saveCast, saveRoster } from '../../src/lib/roster-store.ts';
import { addTo } from '@cartagraph/core/roster/roster.ts';
import { fakeStorage } from './fake-storage.ts';

const origin = book.origins[0]?.id ?? '';
const job = book.jobs[0]?.id ?? '';
const a = { name: 'アル', origin, job };
const b = { name: 'ベル', origin, job };

describe('名簿の保存（#132）', () => {
  const stored = fakeStorage();

  test('シナリオの仲間から加わった冒険者も読む。元データに無いカードを持つ仲間は除く（#147）', () => {
    const act = book.jobs[0]?.acts[0] ?? '';
    const mina = {
      name: 'ミナ',
      text: '',
      from: '洞窟',
      adventurer: { origin, hp: 3, mp: 0, speed: 6, cards: [], acts: [act] },
    };
    const odd = { ...mina, name: 'ギル', adventurer: { ...mina.adventurer, acts: ['nope'] } };
    saveRoster({ list: [a, mina, odd], party: [0, 1, 2] });
    expect(loadRoster(book)).toMatchObject({ list: [a, mina], party: [0, 1] });
  });
  test('子供（#218）と、前に作った冒険者を、いっしょに読む', () => {
    const child = { name: 'リオ', features: [] };
    saveRoster({ list: [a, child], party: [1] });
    expect(loadRoster(book)).toEqual({ list: [a, child], party: [1] });
  });
  test('まだ決めていないカード（#220）も残す。形が違えば、カードだけ無かったことにする', () => {
    const finds = [{ id: 'r:a', title: '納屋裏', cards: [] }];
    saveRoster({ list: [{ ...a, finds }], party: [0] });
    expect(loadRoster(book).list).toEqual([{ ...a, finds }]);
    stored.set('cartagraph.roster', JSON.stringify({ list: [{ ...a, finds: [1] }], party: [0] }));
    expect(loadRoster(book).list).toEqual([a]);
  });
  test('能力値の無かったころに見つけた特徴のカードも、いまの元データのカードで読む（#271）', () => {
    const now = book.features?.feint;
    if (!now?.up) throw new Error('feint に up がありません');
    const { up: _, ...before } = now;
    const own = { ...before, id: 'only-here' };
    const finds = [{ id: 'r:a', title: '納屋裏', cards: [before] }];
    saveRoster({ list: [{ ...a, features: [before, own], finds }], party: [0] });
    const [read] = loadRoster(book).list;
    expect(read?.features).toEqual([now, own]);
    expect(read?.finds?.[0]?.cards).toEqual([now]);
  });
  test('カードの種類が前の名前のまま残っている冒険者も、いまの名前で読む（#277）', () => {
    const own = { id: 'only-here', name: '勘', kind: '身軽', text: '' };
    stored.set('cartagraph.roster', JSON.stringify({ list: [{ ...a, features: [own] }] }));
    expect(loadRoster(book).list[0]?.features).toEqual([{ ...own, kind: '身のこなし' }]);
  });
  test('選んだ顔も残す。知らない顔なら、冒険者は残して、選んでいないことにする（#193）', () => {
    stored.set(
      'cartagraph.roster',
      JSON.stringify({
        list: [
          { ...a, face: 'woman' },
          { ...b, face: 'nobody' },
        ],
        party: [0],
      }),
    );
    expect(loadRoster(book)).toEqual({ list: [{ ...a, face: 'woman' }, b], party: [0] });
  });
  test('結末カード（#211）も読む。形が違うものは無かったことにする', () => {
    const card = {
      scenario: 's',
      beat: 'won',
      title: '狼退治',
      end: '退治',
      at: '2026-12-24',
      who: ['a'],
    };
    const stay = { list: [], party: [], endings: [card, { scenario: 's' }] };
    stored.set('cartagraph.roster', JSON.stringify(stay));
    expect(loadRoster(book)).toEqual({ list: [], party: [], endings: [card] });
  });
  test('何も無ければ、空の名簿', () => {
    expect(loadRoster(book)).toEqual({ list: [], party: [] });
  });
  test('残した名簿を、そのまま読む', () => {
    saveRoster({ list: [a, b], party: [1, 0] });
    expect(loadRoster(book)).toEqual({ list: [a, b], party: [1, 0] });
  });
  test('パーティーを作る前の保存（current の1人）は、その1人のパーティーにする（#147）', () => {
    stored.set('cartagraph.roster', JSON.stringify({ list: [a, b], current: 1 }));
    expect(loadRoster(book)).toEqual({ list: [a, b], party: [1] });
  });
  test('名簿の前の1人だけの保存は、名簿の一人目にし、残すときに消す', () => {
    stored.set('cartagraph.character', JSON.stringify(a));
    const r = loadRoster(book);
    expect(r).toEqual({ list: [a], party: [0] });
    saveRoster(r);
    expect(stored.has('cartagraph.character')).toBe(false);
  });
  test('元データに無い生まれの冒険者や、壊れた保存は、名簿に出さない', () => {
    saveRoster({ list: [{ ...a, origin: 'nowhere' }, b], party: [0, 1] });
    expect(loadRoster(book)).toMatchObject({ list: [b], party: [0] });
    saveRoster({ list: [a, { ...a, job: 'nobody' }, b], party: [2, 1, 0] });
    expect(loadRoster(book)).toMatchObject({ list: [a, b], party: [1, 0] });
    saveRoster({ list: [{ ...a, job: 'nobody' }, b], party: [0] });
    expect(loadRoster(book)).toMatchObject({ list: [b], party: [0] });
    stored.set('cartagraph.roster', '{');
    expect(loadRoster(book)).toEqual({ list: [], party: [] });
  });
  test('読めない冒険者は、遊んで保存しても残り、元データが戻れば、加えたカードごと名簿に戻る（#257）', () => {
    const features = Object.values(book.features ?? {}).slice(0, 2);
    const grown = { ...a, features };
    const last = { title: '狼退治', end: '全滅', at: '2026-12-24T00:00:00.000Z' };
    const older = { character: { ...b, job: book.jobs[1]?.id ?? '' }, ...last, at: '2026-12-20' };
    const r = { list: [grown], party: [0], gone: [{ character: grown, ...last }, older] };
    saveRoster(r);
    const without = { ...book, jobs: book.jobs.slice(1) };
    const other = { ...b, job: without.jobs[0]?.id ?? '' };
    expect(loadRoster(without)).toMatchObject({ list: [], party: [], gone: [older] });
    saveRoster(addTo(loadRoster(without), other));
    saveRoster(loadRoster(without));
    expect(loadRoster(without)).toMatchObject({ list: [other], party: [0] });
    expect(loadRoster(book)).toEqual({ ...r, list: [other, grown] });
  });
  test('出来合いのパーティーの名簿は、納屋裏の名簿と混ざらない（#412）', () => {
    saveRoster({ list: [a], party: [0] });
    expect(loadCast(book, 'city')).toEqual({ list: [], party: [] });
    saveCast('city', { list: [b], party: [0] });
    expect(loadCast(book, 'city')).toEqual({ list: [b], party: [0] });
    expect(loadRoster(book)).toEqual({ list: [a], party: [0] });
  });
});
