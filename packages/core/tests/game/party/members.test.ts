import { lastOf } from '../../../src/game/footprint/footprint.ts';
import { describe, expect, it } from 'vitest';
import { actorOf } from '../../../src/game/party/members.ts';
import { messagesOf } from '../../../src/game/footprint/messages.ts';
import { beginParty } from '../../../src/game/progress/start.ts';
import { playCard } from '../../../src/game/progress/card.ts';
import { replay, reportState } from '../../../src/report/report.ts';
import type { CharacterBook } from '../../../src/card/types.ts';
import type { Outcome, Scenario } from '../../../src/scenario/types.ts';
import { beat, book, card, character, ending } from '@cartagraph/schema/tests/fixtures.ts';

// ミオのほうが、力わざのカードで使う筋力が高い
const party: CharacterBook = {
  ...book,
  cards: { ...book.cards, shove: { id: 'shove', name: '突き飛ばす', kind: '力わざ', text: '' } },
  jobs: [...book.jobs, { ...book.jobs[0]!, id: 'strong', abilities: { 筋力: 6 } }],
  origins: [...book.origins, { id: 'o2', name: '港', text: '', cards: ['push', 'shove'] }],
};
const rio = character;
const mio = { name: 'ミオ', origin: 'o2', job: 'strong' };

const hurt = (extra: Partial<Outcome> = {}): Outcome => ({
  text: ['罠だ'],
  from: 'seed',
  hurt: 2,
  ...extra,
});

const trap = (extra: Partial<Outcome> = {}): Scenario => ({
  id: 't',
  title: 'て',
  summary: 'て',
  kind: 'exam',
  start: 'a',
  party: { min: 1, max: 2 },
  limit: { to: 'fell' },
  beats: { a: beat({ title: 'a', byKind: { 力わざ: hurt(extra) } }), fell: ending() },
});

const hpOf = (s: Scenario, ...cards: string[]) => {
  let p = beginParty(s, party, [rio, mio]);
  for (const id of cards)
    p = playCard(
      p,
      party.cards[id] ?? card(id),
      () => [1, 1],
      (up) => up.at(-1) ?? 0,
    );
  return p;
};

describe('パーティーでカードを出す（#147）', () => {
  it('同じカードを何人も持つときは、その種類のボーナスがいちばん高い人が出す', () => {
    const members = beginParty(trap(), party, [rio, mio]).party;
    expect(actorOf(members, card('push'))).toBe(1);
    // 話すカードは、リオもミオも持つ（どちらも魅力3なので、先に並ぶリオ）
    expect(actorOf(members, card('talk'))).toBe(0);
  });
  it('ダメージは、書かなければカードを出した人が受ける', () => {
    const p = hpOf(trap(), 'push');
    expect(p.party.map((m) => m.hp)).toEqual([3, 1]);
    expect(lastOf(p)?.by).toBe('ミオ');
    expect(messagesOf(p).map((m) => m.text)).toContain('ミオは2のダメージを受けた');
  });
  it('all ならパーティーの全員、random ならランダムにひとりが受ける', () => {
    expect(hpOf(trap({ hurtWho: 'all' }), 'push').party.map((m) => m.hp)).toEqual([1, 1]);
    const r = hpOf(trap({ hurtWho: 'random' }), 'push');
    expect(r.party.map((m) => m.hp)).toEqual([3, 1]);
    expect(r.footprints.at(-1)?.declared).toMatchObject({ who: 1 });
  });
  it('倒れた人はカードを出せず、全員が倒れたら、シナリオの決めたシーンへ行く', () => {
    const p = hpOf(trap({ hurtWho: 'all' }), 'push', 'push');
    expect(p.beatId).toBe('fell');
    expect(lastOf(p)?.fell).toBe(true);
    const one = hpOf(trap(), 'push', 'push', 'push');
    // 2枚目でミオが倒れたので、3枚目の押すカードはリオが出す
    expect(one.party.map((m) => m.hp)).toEqual([1, -1]);
    expect(lastOf(one)?.by).toBe('リオ');
    expect(one.beatId).toBe('a');
  });
  it('気づきの状態から、パーティーのシーンを作り直せる', () => {
    const p = hpOf(trap({ hurtWho: 'random' }), 'push');
    const again = replay(p.scenario, party, reportState(p));
    expect(again.party.map((m) => m.hp)).toEqual(p.party.map((m) => m.hp));
    expect(reportState(p).followers).toEqual([mio]);
  });
});
