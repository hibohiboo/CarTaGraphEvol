import { describe, expect, it } from 'vitest';
import { actorOf, membersOf } from '../../src/game/members.ts';
import { messagesOf } from '../../src/game/messages.ts';
import { beginParty, playCard } from '../../src/game/play.ts';
import { replay, reportState } from '../../src/report/report.ts';
import type { CharacterBook } from '../../src/card/types.ts';
import type { Outcome, Scenario } from '../../src/scenario/types.ts';
import { beat, book, card, character, ending } from '@cartagraph/schema/tests/fixtures.ts';

// ミオのほうが、力のカードで使う筋力が高い
const party: CharacterBook = {
  ...book,
  cards: { ...book.cards, shove: { id: 'shove', name: '突き飛ばす', kind: '力', text: '' } },
  jobs: [...book.jobs, { ...book.jobs[0]!, id: 'strong', abilities: { 筋力: 2, 魅力: 1 } }],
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
  beats: { a: beat({ title: 'a', byKind: { 力: hurt(extra) } }), fell: ending() },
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
  it('同じカードを何人も持つときは、その種類に対応する能力値がいちばん高い人が出す', () => {
    const members = membersOf(beginParty(trap(), party, [rio, mio]));
    expect(actorOf(members, card('push'))).toBe(1);
    // 話すカードは、リオもミオも持つ（ミオも持つ。どちらも魅力1なので、先に並ぶリオ）
    expect(actorOf(members, card('talk'))).toBe(0);
  });
  it('ダメージは、書かなければカードを出した人が受ける', () => {
    const p = hpOf(trap(), 'push');
    expect(membersOf(p).map((m) => m.hp)).toEqual([3, 1]);
    expect(p.last?.by).toBe('ミオ');
    expect(messagesOf(p).map((m) => m.text)).toContain('ミオは2のダメージを受けた');
  });
  it('all ならパーティーの全員、random ならランダムにひとりが受ける', () => {
    expect(membersOf(hpOf(trap({ hurtWho: 'all' }), 'push')).map((m) => m.hp)).toEqual([1, 1]);
    const r = hpOf(trap({ hurtWho: 'random' }), 'push');
    expect(membersOf(r).map((m) => m.hp)).toEqual([3, 1]);
    expect(r.footprints.at(-1)?.who).toBe(1);
  });
  it('倒れた人はカードを出せず、全員が倒れたら、シナリオの決めたシーンへ行く', () => {
    const p = hpOf(trap({ hurtWho: 'all' }), 'push', 'push');
    expect(p.beatId).toBe('fell');
    expect(p.last?.fell).toBe(true);
    const one = hpOf(trap(), 'push', 'push', 'push');
    // 2枚目でミオが倒れたので、3枚目の押すカードはリオが出す
    expect(membersOf(one).map((m) => m.hp)).toEqual([1, -1]);
    expect(one.last?.by).toBe('リオ');
    expect(one.beatId).toBe('a');
  });
  it('気づきの状態から、パーティーのシーンを作り直せる', () => {
    const p = hpOf(trap({ hurtWho: 'random' }), 'push');
    const again = replay(p.scenario, party, reportState(p));
    expect(membersOf(again).map((m) => m.hp)).toEqual(membersOf(p).map((m) => m.hp));
    expect(reportState(p).followers).toEqual([mio]);
  });
});
