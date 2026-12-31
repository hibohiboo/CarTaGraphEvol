import { describe, expect, it } from 'vitest';
import type { Card, Keepsake } from '../src/card/types.ts';
import { playCard } from '../src/game/progress/card.ts';
import barnJson from '../../../scenarios/barn.json';
import guestJson from '../../../scenarios/guest.json';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { currentBeat, type Play } from '../src/game/play.ts';
import { trailOf } from '../src/game/footprint/trail.ts';
import { logOf } from '../src/game/footprint/log.ts';
import { actionCard, havingOf, isOpen } from '../src/game/progress/answer.ts';
import { beginParty } from '../src/game/progress/start.ts';
import { replay, reportState } from '../src/report/report.ts';
import { grantsIn, offersIn } from '../src/roster/ending.ts';
import { checkScenario } from '../src/scenario/check.ts';
import { outcomesOf } from '../src/scenario/dealt.ts';
import { LEADS, natureWord } from '../src/scenario/natures.ts';
import type { Nature } from '../src/scenario/types.ts';
import { book, put } from './cave.ts';

const guest = parseScenario(guestJson);
const barn = parseScenario(barnJson);
const stories = [barn, guest];
const start = (keepsakes: Keepsake[] = [], known = stories) =>
  beginParty(guest, book, [{ name: 'リオ', keepsakes }], known);
const walk = (play: Play, ...ids: string[]) =>
  ['go-see', ...ids].reduce((p, id) => put(p, id, [6, 6]), play);
const shown = (play: Play) =>
  currentBeat(play)
    .sceneCards.filter((c) => isOpen(c, play.tried, havingOf(play)))
    .map((c) => c.card.name);
const keptIn = (s: typeof guest, nature: Nature) =>
  Object.values(s.beats).flatMap((b) =>
    b.sceneCards.flatMap((c) => (c.nature === nature ? (c.outcome.keepsake ?? []) : [])),
  );
const PAIRS = [
  ['負けずぎらい', 'こわがり'],
  ['おっとり', 'ちゃっかり者'],
  ['空想好き', 'しっかり者'],
];

describe('4話目「本物の冒険者」（#372）', () => {
  it('検査に通り、3話目の続きになっている', () => {
    expect(checkScenario(guest, book)).toEqual([]);
    expect(guest.follows).toBe('howl');
  });
  it('だれも傷つかず、戦闘も、結末で選ぶ特徴も無い', () => {
    expect(outcomesOf(guest).filter((o) => o.outcome.hurt ?? o.outcome.feature)).toEqual([]);
    expect(Object.values(guest.beats).filter((b) => b.battle)).toEqual([]);
  });
  it('いちばん片寄った性格の1枚と、その反対の1枚を見せる', () => {
    expect(shown(walk(start(), 'spar', 'tie-cloth', 'lend-lid'))).toEqual(PAIRS[0]);
    expect(shown(walk(start(), 'watch-guest', 'chat', 'ask-first', 'lend-lid'))).toEqual(PAIRS[1]);
    expect(shown(walk(start(), 'chat', 'chat', 'stamp-back'))).toEqual(PAIRS[2]);
  });
  it('どの性格にも、ちょうど1組の2枚が出る', () => {
    const cards = guest.beats['gift']?.sceneCards ?? [];
    for (const lead of LEADS) {
      const names = cards
        .filter((c) => isOpen(c, [], { ids: [], lead, kept: [], here: [] }))
        .map((c) => c.card.name);
      expect(PAIRS).toContainEqual(names);
    }
  });
  it('前の話で選んだ行動も数え、ネルのひとことと同じ性格になる', () => {
    const bold = keptIn(barn, 'bold');
    const path = ['chat', 'chat', 'lend-lid'];
    expect(shown(walk(start(bold), ...path))).toEqual(PAIRS[0]);
    expect(natureWord(walk(start(bold), ...path))).toBe('まっさきに、とびだす人です');
    expect(shown(walk(start(bold, [guest]), ...path))).toEqual(PAIRS[1]);
  });
  it('過去ログにも、そのとき読んだネルのひとことが残る', () => {
    const at = walk(start(), 'spar', 'tie-cloth', 'promise-bell');
    const lines = logOf(put(at, 'get-timid')).flatMap((s) => s.lines.map((l) => l.text));
    expect(lines).toContain('ネル：「{名前}さんは、まっさきに、とびだす人です」');
  });
  it('選んだ1枚は、結末で選ばせず、そのまま渡す。見せるカードは、もらう特徴と同じ', () => {
    const play = put(walk(start(), 'spar', 'tie-cloth', 'promise-bell'), 'get-timid');
    expect(currentBeat(play).end).toBe(true);
    expect(offersIn(play, book)).toEqual([]);
    expect(grantsIn(play, book).map((g) => g.cards)).toEqual([[book.features?.['timid']]]);
    for (const c of guest.beats['gift']?.sceneCards ?? []) {
      const [given] = c.outcome.grant ?? [];
      const feature = typeof given === 'string' ? book.features?.[given] : given;
      expect(feature).toMatchObject({ name: c.card.name, text: c.card.text });
      expect(actionCard(c, book.features).kind).toBe(feature?.kind);
    }
  });
  it('旅路ボードでも、もらう行動だけを、特徴として見せる（#376）', () => {
    const play = put(walk(start(), 'spar', 'tie-cloth', 'promise-bell'), 'get-timid');
    const cards = trailOf(play, book).flatMap((s) => s.cards);
    expect(cards.filter((c) => c.feature).map((c) => c.card.id)).toEqual(['get-timid']);
  });
  it('能力値の上がらない特徴も、出せば旅路ボードで特徴として見せる（#376）', () => {
    const order: Card = { id: 'order', name: '号令', kind: '話術', text: '' };
    const party = [{ name: 'リオ', features: [order] }];
    const at = put(beginParty(guest, book, party, stories), 'go-see');
    const cards = trailOf(playCard(at, order), book).flatMap((s) => s.cards);
    expect(cards.filter((c) => c.feature).map((c) => c.card.id)).toEqual(['order']);
  });
  it('気づきから作り直しても、同じ2枚が出る', () => {
    const play = walk(start(keptIn(barn, 'bold')), 'chat', 'chat', 'lend-lid');
    expect(shown(replay(guest, book, reportState(play), stories))).toEqual(PAIRS[0]);
  });
  it('手合わせは、当たっても外れても先へ進む', () => {
    const at = put(start(), 'go-see');
    expect(put(at, 'spar', [6, 6]).keepsakes?.at(-1)?.card.id).toBe('guest-touch');
    expect(put(at, 'spar', [1, 1]).keepsakes?.at(-1)?.card.id).toBe('guest-hide');
    expect(put(at, 'spar', [1, 1]).beatId).toBe('quest');
  });
});
