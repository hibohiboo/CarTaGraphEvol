import type {
  TrailCard,
  TrailField,
  TrailRound,
  TrailScene,
} from '@cartagraph/schema/game/memory.ts';
import { featureOf } from '../card/features.ts';
import type { Card, CharacterBook } from '../card/types.ts';
import { roundLine, type BattleEnd } from './battle.ts';
import { leaderOf } from './members.ts';
import { outcomeNotes } from './messages.ts';
import type { Beat } from '../scenario/types.ts';
import {
  BATTLE_START,
  currentBeat,
  END_LINE,
  playAct,
  playCard,
  playEquip,
  playFate,
  playMove,
  restart,
  type Footprint,
  type Last,
  type Play,
} from './play.ts';

export type { TrailCard, TrailField, TrailRound, TrailScene };

/** 足跡に、結果は残さない。結果と戦闘のラウンドは、始めからなぞって作り直す（#106） */

function stepOn(before: Play, f: Footprint, book: CharacterBook): Play {
  const p = { ...before, scenario: f.scenario };
  const { dice } = f;
  const fixed = dice && (() => dice);
  if (p.now.in === 'trial') return playFate(p, fixed);
  if (f.equip) return playEquip(p, f.card.id, f.equip === 'on');
  if (p.now.in === 'scene') return playCard(p, f.card, fixed, () => f.who ?? 0);
  if (f.by !== undefined) return playMove(p, f.by, f.card.id, f.target);
  const act = f.card.id === 'flee' ? 'flee' : book.acts[f.card.id];
  if (!act) throw new Error(`技 "${f.card.id}" がありません`);
  return playAct(p, act, f.target, fixed);
}

function dealtOn(beat: Beat, before: Play | undefined): Card[] {
  const had = before?.held ?? [];
  return (beat.deal ?? [])
    .filter((d) => !had.some((h) => h.card.id === d.card.id))
    .map((d) => d.card);
}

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
  return beat ? withFlips(fieldOf(beat), play.last).filter((f) => f.back) : [];
}

function sceneOf(p: Play, before: Play | undefined, lines: string[]): TrailScene {
  const beat = currentBeat(p);
  const scene: TrailScene = {
    beatId: p.beatId,
    title: beat.title,
    dealt: dealtOn(beat, before),
    cards: [],
    ...(beat.end ? { end: true } : {}),
    ...(beat.field ? { field: fieldOf(beat) } : {}),
  };
  if (beat.battle) {
    scene.battle = { rounds: [{ round: 1, lines: [] }] };
    addLines(
      scene,
      lines.filter((l) => l !== BATTLE_START),
    );
  }
  return scene;
}

const ENDS: BattleEnd[] = ['win', 'lose', 'flee'];

function addLines(scene: TrailScene, lines: string[]): void {
  const battle = scene.battle;
  if (!battle) return;
  for (const line of lines) {
    const last = battle.rounds.at(-1);
    if (!last) return;
    if (line === roundLine(last.round + 1)) {
      battle.rounds.push({ round: last.round + 1, lines: [] });
      continue;
    }
    last.lines.push(line);
    const end = ENDS.find((k) => END_LINE[k] === line);
    if (end) battle.end = end;
  }
}

function addFeatures(scene: TrailScene, p: Play, next: Play, book: CharacterBook): void {
  const fresh = (next.found ?? []).slice(p.found?.length ?? 0);
  if (!scene.battle || fresh.length === 0) return;
  const cards = [...(scene.battle.features ?? []), ...fresh.map((f) => featureOf(book, f.feature))];
  scene.battle.features = cards.filter((c, i) => cards.findIndex((x) => x.id === c.id) === i);
}

function cardOf(p: Play, last: Last, book: CharacterBook): TrailCard {
  const { card, roll } = last;
  const cards = (last.outcome.feature ?? []).map((f) => featureOf(book, f));
  return {
    card,
    ...(roll ? { roll } : {}),
    notes: outcomeNotes(p, last),
    ...(cards.length > 0
      ? { features: { cards, by: last.by ?? leaderOf(p.party).character.name } }
      : {}),
  };
}

function addCard(scene: TrailScene, next: Play, last: Last, book: CharacterBook): void {
  scene.cards.push(cardOf(next, last, book));
  if (scene.field) scene.field = withFlips(scene.field, last);
}

/** 移った先で戦闘が始まったら、始まりの知らせからあとは次のシーンのもの */
function record(
  scene: TrailScene,
  [p, next]: [Play, Play],
  f: Footprint,
  book: CharacterBook,
): TrailScene | undefined {
  const moved = next.beatId !== p.beatId;
  const at = moved ? next.notices.indexOf(BATTLE_START) : -1;
  const lines = at < 0 ? next.notices : next.notices.slice(0, at);
  if (p.now.in === 'trial') scene.fates = [...(scene.fates ?? []), ...lines];
  else if (p.now.in === 'battle') {
    addLines(scene, lines);
    addFeatures(scene, p, next, book);
  } else if (f.equip) scene.cards.push({ card: f.card, equip: f.equip, notes: next.notices });
  else if (next.last) addCard(scene, next, next.last, book);
  return moved ? sceneOf(next, p, at < 0 ? [] : next.notices.slice(at)) : undefined;
}

/** 始まりと、足跡を1つなぞるごとの状態 */
export function stepsOf(play: Play, book: CharacterBook): Play[] {
  let p = restart(play, book);
  return [p, ...play.footprints.map((f) => (p = stepOn(p, f, book)))];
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
  const [start, ...steps] = stepsOf(play, book);
  if (!start) return [];
  let p = start;
  const scenes = [sceneOf(p, undefined, p.notices)];
  for (const [i, next] of steps.entries()) {
    const f = play.footprints[i];
    const scene = scenes.at(-1);
    const fresh = scene && f && record(scene, [p, next], f, book);
    if (fresh) {
      // 同じシーンに戻ってきたら、場のカードは、前に裏返したままにする（#216）
      const been = scenes.filter((s) => s.beatId === fresh.beatId).at(-1);
      scenes.push(been?.field ? { ...fresh, field: been.field } : fresh);
    }
    p = next;
  }
  return refreshLast(scenes, play);
}

const END_WORD: Record<BattleEnd, string> = { win: '勝ち', lose: '負け', flee: '逃げた' };

export const endWord = (end: BattleEnd | undefined): string => (end ? END_WORD[end] : '途中');

function sceneText(s: TrailScene): string {
  if (s.battle) {
    return `${s.title}（${String(s.battle.rounds.length)}ラウンド・${endWord(s.battle.end)}）`;
  }
  const cards = s.cards.map(({ card, roll }) =>
    roll ? `${card.name}［出目 ${String(roll.dice[0])}＋${String(roll.dice[1])}］` : card.name,
  );
  return cards.length > 0 ? `${s.title}（${cards.join('・')}）` : s.title;
}

export const trailText = (scenes: TrailScene[]): string => scenes.map(sceneText).join(' → ');
