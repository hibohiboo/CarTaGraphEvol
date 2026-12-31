import { describe, expect, it } from 'vitest';
import { logOf } from '../../../src/game/footprint/log.ts';
import { messagesOf } from '../../../src/game/footprint/messages.ts';
import { trailOf } from '../../../src/game/footprint/trail.ts';
import { partyHand } from '../../../src/game/party/members.ts';
import {
  absentOf,
  carriedBy,
  heldHere,
  hereOf,
  holding,
  membersHere,
  placeOf,
  placeOfMember,
} from '../../../src/game/party/split.ts';
import type { Play } from '../../../src/game/play.ts';
import { havingOf, isOpen } from '../../../src/game/progress/answer.ts';
import { playCard } from '../../../src/game/progress/card.ts';
import { canEquip } from '../../../src/game/progress/equip.ts';
import { playSplit } from '../../../src/game/progress/split.ts';
import { beginParty } from '../../../src/game/progress/start.ts';
import { replay, reportState } from '../../../src/report/report.ts';
import type { Beat, Outcome, Scenario, SplitSpec } from '../../../src/scenario/types.ts';
import { beat, book, card, character, ending } from '@cartagraph/schema/tests/fixtures.ts';

const item = (id: string) => ({
  group: '持ち物' as const,
  card: { ...card('talk'), id, name: id },
});
const to = (next: string, extra: Partial<Outcome> = {}): Outcome => ({
  text: [],
  to: next,
  from: 'seed',
  ...extra,
});

const story: Scenario = {
  id: 't',
  title: 'て',
  summary: 'て',
  kind: 'exam',
  start: 'part',
  party: { min: 3, max: 3 },
  limit: { to: 'fell' },
  beats: {
    part: beat({
      title: '分かれ道',
      deal: [item('medicine'), item('lamp')],
      split: {
        ask: '残る人を選ぶ',
        pick: 2,
        groups: [
          { id: 'stay', label: '残る', place: '屋敷' },
          { id: 'go', label: '市場へ', place: '市場', holds: ['lamp'] },
        ],
        to: 'stay',
      },
    }),
    stay: beat({
      title: '屋敷',
      group: 'stay',
      text: ['静かだ。', 'リオ：「行こう」', 'ミオ：「うん」'],
      sceneCards: [
        {
          card: { id: 'only-mio', name: '', text: '' },
          when: { here: ['ミオ'] },
          outcome: to('go'),
        },
      ],
      byKind: {
        話術: to('go', { text: ['ミオ：「え」', 'カイ：「なに」'], gain: [item('key')] }),
        力わざ: { text: [], hurt: 3, hurtWho: 'all', from: 'seed' },
      },
    }),
    go: beat({ title: '市場', group: 'go', place: '水路', byKind: { 話術: to('meet') } }),
    meet: beat({ title: '合流' }),
    fell: ending(),
  },
};
const cast = ['リオ', 'ミオ', 'カイ'].map((name) => ({ ...character, name }));
const start = beginParty(story, book, cast);
const ids = (play: Play) => heldHere(play).map((d) => d.card.id);
const talk = (play: Play) => playCard(play, card('talk'));

describe('二手に分かれる（#419）', () => {
  it('選んだ人がはじめの組、残りがもう一方の組になり、組のシーンには、その人たちだけがいる', () => {
    const stay = playSplit(start, [2, 0]);
    expect(stay.beatId).toBe('stay');
    expect(hereOf(stay)).toEqual([0, 2]);
    expect(messagesOf(stay).map((m) => m.text)).toEqual(['リオとカイは、残る', 'ミオは、市場へ']);
    const go = talk(stay);
    expect(hereOf(go)).toEqual([1]);
    expect(hereOf(talk(go))).toEqual([0, 1, 2]);
  });

  it('人数が合わない・同じ人・いない人では、分かれられない', () => {
    for (const who of [[0], [0, 1, 2], [0, 0], [0, 3]]) expect(playSplit(start, who)).toBe(start);
  });

  it('手札は、その場の人のもの。いない人しか持たないカードは、出せない', () => {
    const stay = playSplit(start, [0, 2]);
    expect(partyHand(book, membersHere(stay)).flatMap((c) => c.owners)).not.toContain('ミオ');
    const mine = {
      ...stay,
      party: stay.party.map((m, i) => ({ ...m, cards: i === 1 ? ['talk'] : [] })),
    };
    expect(talk(mine)).toBe(mine);
  });

  it('台詞は、その場にいる人のものだけが出る', () => {
    const stay = playSplit(start, [0, 2]);
    const go = talk(stay);
    expect(messagesOf(go).map((m) => m.text)).toEqual(['カイ：「なに」', '「key」を手に入れた']);
    expect(logOf(go)[1]).toMatchObject({ title: '屋敷', place: '屋敷' });
    const lines = logOf(go)[1]?.lines.map((l) => l.text);
    expect(lines).toContain('リオ：「行こう」');
    expect(lines).not.toContain('ミオ：「うん」');
  });

  it('持ち物は、組ごとに分かれる。手に入れた物は、その組が持ち、合流すると、全員のものに戻る', () => {
    const stay = playSplit(start, [0, 1]);
    expect(ids(stay)).toEqual(['medicine']);
    const go = talk(stay);
    expect(ids(go)).toEqual(['lamp']);
    expect(ids(talk(go))).toEqual(['medicine', 'lamp', 'key']);
  });

  it('冒険者証の持ち物は、組のはじめの1人に出る', () => {
    const go = talk(playSplit(start, [0, 1]));
    expect(carriedBy(go, 0)?.map((d) => d.card.id)).toEqual(['medicine', 'key']);
    expect(carriedBy(go, 1)).toBeUndefined();
    expect(carriedBy(go, 2)?.map((d) => d.card.id)).toEqual(['lamp']);
    expect(carriedBy(talk(go), 2)).toBeUndefined();
  });

  it('here の行動カードは、その人がいるときだけ出る', () => {
    const [scene] = story.beats.stay?.sceneCards ?? [];
    const open = (who: number[]) => {
      const play = playSplit(start, who);
      return scene && isOpen(scene, [], havingOf(play));
    };
    expect(open([0, 1])).toBe(true);
    expect(open([0, 2])).toBe(false);
  });

  it('here の行動カードは、その人が出したことになる（#423）', () => {
    const at = playCard(playSplit(start, [0, 1]), { id: 'only-mio', name: '', text: '' });
    const lasts = at.footprints.flatMap((f) => f.results).filter((r) => r.type === 'card');
    expect(lasts.map((r) => r.last.by)).toEqual(['ミオ']);
  });

  it('全員が受けるダメージは、その場の人だけが受け、その場の全員が倒れたら、倒れたときの行き先へ行く', () => {
    const play = playSplit(start, [0, 2]);
    const low = { ...play, party: play.party.map((m) => ({ ...m, hp: 3 })) };
    const hit = playCard(low, card('push'));
    expect(hit.party.map((m) => m.hp)).toEqual([0, 3, 0]);
    expect(hit.beatId).toBe('fell');
  });

  it('場所は、組のシーンだけに出る。いない人の居場所は、その組が最後にいたところ', () => {
    const stay = playSplit(start, [0, 2]);
    expect([placeOf(stay), placeOfMember(stay, 1)]).toEqual(['屋敷', '市場']);
    const go = talk(stay);
    expect([placeOf(go), placeOfMember(go, 0)]).toEqual(['水路', '屋敷']);
    expect(absentOf(go)).toEqual(['リオ', 'カイ']);
    expect(placeOf(talk(go))).toBeUndefined();
    expect(trailOf(go, book).map((s) => s.place)).toEqual([undefined, '屋敷', '水路']);
    expect(trailOf(go, book)[0]?.split).toEqual(['リオとカイは、残る', 'ミオは、市場へ']);
  });

  it('もう一度分かれたら、いない人の居場所は、新しい組の場所になる', () => {
    const first = talk(playSplit(start, [0, 2]));
    const [stay, go] = story.beats.part?.split?.groups ?? [];
    if (!stay || !go) throw new Error('part');
    const split: SplitSpec = {
      ask: '',
      pick: 2,
      groups: [stay, { ...go, place: '港' }],
      to: 'stay',
    };
    const beats = { ...story.beats, part: beat({ title: '', split }) };
    const again: Play = { ...first, beatId: 'part', scenario: { ...story, beats } };
    expect(placeOfMember(playSplit(again, [0, 2]), 1)).toBe('港');
  });

  it('もう一方の組が持つ物を、また手に入れても、持ち主は移らない', () => {
    const stay = playSplit(start, [0, 1]);
    const { split } = { ...stay, ...holding(stay, [item('lamp'), item('rope')]) };
    expect(split?.holds).toMatchObject({ lamp: 'go', rope: 'stay' });
  });

  it('組のシーンで配ったカードは、その組だけが持つ', () => {
    const stay: Beat = { ...beat({ title: '屋敷' }), ...story.beats.stay, deal: [item('rope')] };
    const beats = { ...story.beats, stay };
    const at = playSplit({ ...start, scenario: { ...story, beats } }, [0, 1]);
    expect(ids(at)).toEqual(['medicine', 'rope']);
    expect(ids(talk(at))).toEqual(['lamp']);
  });

  it('装備は、リーダーがその場にいるときだけ、付け外しできる', () => {
    expect(canEquip(playSplit(start, [0, 1]))).toBe(true);
    expect(canEquip(playSplit(start, [1, 2]))).toBe(false);
  });

  it('気づきから、同じ組で作り直せる', () => {
    const go = talk(playSplit(start, [2, 0]));
    const again = replay(story, book, reportState(go));
    expect(again.split).toEqual(go.split);
    expect(again.beatId).toBe('go');
  });
});
