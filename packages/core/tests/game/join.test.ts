import { describe, expect, it } from 'vitest';
import { handOf, profileOf, statsOf } from '../../src/card/character.ts';
import type { Joined } from '../../src/card/types.ts';
import { joinersOf } from '../../src/game/join.ts';
import { membersOf } from '../../src/game/members.ts';
import { beginParty, currentBeat, fillText, playCard, type Play } from '../../src/game/play.ts';
import type { Scenario } from '../../src/scenario/types.ts';
import { beat, book, character, ending } from '@cartagraph/schema/tests/fixtures.ts';

const adventurer = { origin: 'o', hp: 3, mp: 0, speed: 6, cards: ['talk'], acts: ['hit'] };
const go = (id: string, to: string) => ({
  card: { id, name: id, kind: '身軽' as const, text: '' },
  outcome: { text: [''], to, from: 'seed' as const },
});
const mina = {
  group: '仲間' as const,
  card: { id: 'm', name: '光', kind: '知恵' as const, text: '' },
};

/** a でミナに会い、「帰る」で join のある結末へ、「残る」で join の無い結末へ */
const cave = (): Scenario => ({
  id: 'cave',
  title: '洞窟',
  summary: '',
  kind: 'exam',
  start: 'a',
  companions: { mina: { name: 'ミナ', text: '杖の娘', adventurer } },
  beats: {
    a: beat({
      title: 'a',
      situation: ['入口'],
      deal: [{ ...mina, companion: 'mina' }],
      sceneCards: [go('home', 'home'), go('stay', 'stay')],
    }),
    home: { ...ending(), join: ['mina'] },
    stay: ending(),
  },
});

const take = (p: Play, id: string) => {
  const c = currentBeat(p).sceneCards.find((x) => x.card.id === id)?.card;
  if (!c) throw new Error(id);
  return playCard(p, c);
};

/** ミナと、join のある結末まで進める */
const goHome = (s: Scenario) => take(beginParty(s, book, [character]), 'home');

describe('シナリオの仲間を酒場に登録する（#147）', () => {
  it('仲間の顔は、登録した冒険者にも引き継ぐ。書いていなければ付けない（#193）', () => {
    const faced: Scenario = {
      ...cave(),
      companions: { mina: { name: 'ミナ', text: '杖の娘', adventurer, face: 'woman' } },
    };
    expect(joinersOf(goHome(faced))[0]?.face).toBe('woman');
    expect(joinersOf(goHome(cave()))[0]).not.toHaveProperty('face');
  });
  it('join を書いた結末に着いたら、いっしょにいる仲間が、シナリオに書いた値の冒険者になる', () => {
    const start = beginParty(cave(), book, [character]);
    expect(joinersOf(start)).toEqual([]);
    expect(joinersOf(take(start, 'home'))).toEqual([
      { name: 'ミナ', text: '杖の娘', from: '洞窟', adventurer },
    ]);
    expect(joinersOf(take(start, 'stay'))).toEqual([]);
  });
  it('加わった冒険者は、ふつうの冒険者と同じく手札から能力値を数え、パーティーで遊べる', () => {
    const joined: Joined = { name: 'ミナ', text: '杖の娘', from: '洞窟', adventurer };
    expect(profileOf(book, joined)).toBe('村生まれ、洞窟で加わった仲間');
    expect(handOf(book, joined).map((c) => c.id)).toEqual(['push', 'talk', 'peek']);
    expect(statsOf(book, joined)).toEqual({
      abilities: { 力: 1, 話術: 1, 観察: 1 },
      hp: 3,
      mp: 0,
      speed: 6,
    });
    const p = beginParty(cave(), book, [character, joined]);
    expect(membersOf(p).map((m) => m.character.name)).toEqual(['リオ', 'ミナ']);
  });
  it('{生まれ} はシナリオに書いた生まれで、加入したシナリオの題にならない（#159）', () => {
    const joined: Joined = { name: 'ミナ', text: '', from: '洞窟', adventurer };
    expect(fillText('{名前}は、{生まれ}の出', book, joined)).toBe('ミナは、村の出');
  });
});
