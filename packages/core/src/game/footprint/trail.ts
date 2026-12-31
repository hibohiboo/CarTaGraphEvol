import type {
  TrailCard,
  TrailField,
  TrailRound,
  TrailScene,
} from '@cartagraph/schema/game/memory.ts';
import { featureOf } from '../../card/features.ts';
import type { Card, CharacterBook } from '../../card/types.ts';
import type { Beat } from '../../scenario/types.ts';
import type { BattleEnd } from '../battle/battle.ts';
import { leaderOf } from '../party/members.ts';
import { outcomeNotes } from './messages.ts';
import { currentBeat, type Play } from '../play.ts';
import { lastOf, noticeOf, type Last, type Result } from './footprint.ts';

export type { TrailCard, TrailField, TrailRound, TrailScene };

const fieldOf = (beat: Beat): TrailField[] =>
  (beat.field ?? []).map(({ id, ...front }) => ({ id, front }));

const withFlips = (field: TrailField[], last: Last | undefined): TrailField[] =>
  field.map((f) => {
    const to = last?.outcome.flip?.find((x) => x.id === f.id);
    return to ? { ...f, back: { name: to.name, text: to.text } } : f;
  });

/** 応えを読むあいだに、裏返るところを見せる */
export function flipsOf(play: Play): TrailField[] {
  const at = play.footprints.at(-1)?.beatId;
  const beat = at === undefined ? undefined : play.scenario.beats[at];
  return beat ? withFlips(fieldOf(beat), lastOf(play)).filter((f) => f.back) : [];
}

const sceneOf = ({
  beatId,
  beat,
  dealt,
  place,
}: Extract<Result, { type: 'enter' }>): TrailScene => ({
  beatId,
  title: beat.title,
  ...(place === undefined ? {} : { place }),
  dealt,
  cards: [],
  ...(beat.end ? { end: true } : {}),
  ...(beat.field ? { field: fieldOf(beat) } : {}),
  ...(beat.battle ? { battle: { rounds: [{ round: 1, lines: [] }] } } : {}),
});

interface Party {
  leader: string;
  /** 持っている特徴のカードの id */
  features: string[];
}

function cardOf(last: Last, { leader, features }: Party, book: CharacterBook): TrailCard {
  const { card, roll } = last;
  const cards = (last.outcome.feature ?? []).map((f) => featureOf(book, f));
  return {
    card,
    ...(last.outcome.grant || features.includes(card.id) ? { feature: true } : {}),
    ...(roll ? { roll } : {}),
    notes: outcomeNotes(last),
    ...(cards.length > 0 ? { features: { cards, by: last.by ?? leader } } : {}),
  };
}

const unique = (cards: Card[]): Card[] =>
  cards.filter((c, i) => cards.findIndex((x) => x.id === c.id) === i);

type Battle = NonNullable<TrailScene['battle']>;

function addToBattle(battle: Battle, r: Result, book: CharacterBook): void {
  if (r.type === 'round') battle.rounds.push({ round: r.round, lines: [] });
  else if (r.type === 'found') {
    const cards = r.features.map((f) => featureOf(book, f));
    battle.features = unique([...(battle.features ?? []), ...cards]);
  } else if (r.type !== 'battle') {
    const line = noticeOf(r);
    if (line !== undefined) battle.rounds.at(-1)?.lines.push(line);
    if (r.type === 'end') battle.end = r.end;
  }
}

const equipCard = (r: Extract<Result, { type: 'equip' }>): TrailCard => ({
  card: { ...r.gear, kind: '力わざ' },
  equip: r.on ? 'on' : 'off',
  notes: [noticeOf(r)].flatMap((text) => text ?? []),
});

function addCard(scene: TrailScene, card: TrailCard, last?: Last): void {
  scene.cards.push(card);
  if (scene.field) scene.field = withFlips(scene.field, last);
}

function addTo(scene: TrailScene, r: Result, party: Party, book: CharacterBook): void {
  const { battle } = scene;
  if (r.type === 'fate') scene.fates = [...(scene.fates ?? []), r.text];
  else if (r.type === 'split')
    scene.split = [...(scene.split ?? []), ...[noticeOf(r)].flatMap((t) => t ?? [])];
  else if (r.type === 'card') addCard(scene, cardOf(r.last, party, book), r.last);
  else if (r.type === 'equip' && (!battle || battle.end)) addCard(scene, equipCard(r));
  else if (battle) addToBattle(battle, r, book);
}

/** GM が、いまいるシーンの題や結末の印を直したら、すぐに合わせる（#340） */
function refreshLast(scenes: TrailScene[], play: Play): TrailScene[] {
  const last = scenes.at(-1);
  if (!last) return scenes;
  const { end: _, ...rest } = last;
  const { title, end } = currentBeat(play);
  return [...scenes.slice(0, -1), { ...rest, title, ...(end ? { end: true } : {}) }];
}

export function trailOf(play: Play, book: CharacterBook): TrailScene[] {
  const party: Party = {
    leader: leaderOf(play.party).character.name,
    features: play.party.flatMap((m) => (m.character.features ?? []).map((f) => f.id)),
  };
  const scenes: TrailScene[] = [];
  for (const r of play.footprints.flatMap((f) => f.results)) {
    const scene = scenes.at(-1);
    if (r.type === 'enter') {
      const fresh = sceneOf(r);
      // 同じシーンに戻ってきたら、場のカードは、前に裏返したままにする（#216）
      const been = scenes.filter((s) => s.beatId === r.beatId).at(-1);
      scenes.push(been?.field ? { ...fresh, field: been.field } : fresh);
    } else if (scene) addTo(scene, r, party, book);
  }
  return refreshLast(scenes, play);
}

const END_WORD: Record<BattleEnd, string> = { win: '勝ち', lose: '負け', flee: '逃げた' };

export const endWord = (end: BattleEnd | undefined): string => (end ? END_WORD[end] : '途中');

function sceneText(s: TrailScene): string {
  if (s.split) return `${s.title}（${s.split.join('。')}）`;
  if (s.battle) {
    return `${s.title}（${String(s.battle.rounds.length)}ラウンド・${endWord(s.battle.end)}）`;
  }
  const cards = s.cards.map(({ card, roll }) =>
    roll ? `${card.name}［出目 ${String(roll.dice[0])}＋${String(roll.dice[1])}］` : card.name,
  );
  return cards.length > 0 ? `${s.title}（${cards.join('・')}）` : s.title;
}

export const trailText = (scenes: TrailScene[]): string => scenes.map(sceneText).join(' → ');
