import { featureOf } from '../card/features.ts';
import type { Card, CharacterBook } from '../card/types.ts';
import { roundLine, type BattleEnd } from './battle.ts';
import { outcomeNotes } from './messages.ts';
import type { Beat } from '../scenario/types.ts';
import {
  BATTLE_START,
  currentBeat,
  END_LINE,
  playAct,
  playCard,
  playEquip,
  playMove,
  restart,
  type Footprint,
  type Last,
  type Play,
} from './play.ts';

/**
 * 足跡を場面ごとにまとめる（#106）。足跡に残すのは冒険者の手だけで、
 * 場面ごとの中身（出した札の結果・戦闘のラウンド）は、始めからなぞって作り直す。
 * 同じ場面に戻ってきたら、別の場面として並べる。
 */

/** 場面で出した札と、その結果 */
export interface TrailCard {
  card: Card;
  roll?: Last['roll'];
  /** 札の出入り・ダメージ・倒れた */
  notes: string[];
  /** 結果に書かれた特徴と、札を出した人の名前（#165）。デバッグモードのときだけ見せる */
  features?: { cards: Card[]; by: string };
}

/** 戦闘の1ラウンド：起きたことの知らせ */
export interface TrailRound {
  round: number;
  lines: string[];
}

/** 足跡の1場面 */
export interface TrailScene {
  beatId: string;
  title: string;
  /** 場面に入ったときに配られた札（仲間・持ち物） */
  dealt: Card[];
  cards: TrailCard[];
  /** 戦闘の場面なら、ラウンドと勝敗（終わっていなければ end は無い）。features は戦闘で見つけた特徴（#201）で、デバッグモードのときだけ見せる */
  battle?: { rounds: TrailRound[]; end?: BattleEnd; features?: Card[] };
  /** 結末 */
  end?: boolean;
}

/**
 * 足跡の1手をなぞる。装備の付け外し（#111）、戦闘の最中なら技（逃げるも）か、指示した仲間の行動（#109）、
 * そうでなければ札を出す
 */
function stepOn(p: Play, f: Footprint, book: CharacterBook): Play {
  const { dice } = f;
  const fixed = dice && (() => dice);
  if (f.equip) return playEquip(p, f.card.id, f.equip === 'on');
  if (!p.battle) return playCard(p, f.card, fixed, () => f.who ?? 0);
  if (f.by !== undefined) return playMove(p, f.by, f.card.id, f.target);
  const act = f.card.id === 'flee' ? 'flee' : book.acts[f.card.id];
  if (!act) throw new Error(`技 "${f.card.id}" がありません`);
  return playAct(p, act, f.target, fixed);
}

/** 場面に入ったときに配られた札：前に持っていなかったもの */
function dealtOn(beat: Beat, before: Play | undefined): Card[] {
  const had = before?.held ?? [];
  return (beat.deal ?? [])
    .filter((d) => !had.some((h) => h.card.id === d.card.id))
    .map((d) => d.card);
}

/** 場面に入ったところ。戦闘の場面なら、始まりの知らせから1ラウンド目を作る */
function sceneOf(p: Play, before: Play | undefined, lines: string[]): TrailScene {
  const beat = currentBeat(p);
  const scene: TrailScene = {
    beatId: p.beatId,
    title: beat.title,
    dealt: dealtOn(beat, before),
    cards: [],
    ...(beat.end ? { end: true } : {}),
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

/** 戦闘の知らせを、ラウンドに分けて足す。終わりの知らせがあれば、勝敗も決める */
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

/** 戦闘の1手で見つけた特徴を足す（#201）。全員が見つけても、同じ札は1枚だけ */
function addFeatures(scene: TrailScene, p: Play, next: Play, book: CharacterBook): void {
  const fresh = (next.found ?? []).slice(p.found?.length ?? 0);
  if (!scene.battle || fresh.length === 0) return;
  const cards = [...(scene.battle.features ?? []), ...fresh.map((f) => featureOf(book, f.feature))];
  scene.battle.features = cards.filter((c, i) => cards.findIndex((x) => x.id === c.id) === i);
}

/** 出した札と、その結果。結果に特徴が書かれていれば、それも残す（#165） */
function cardOf(p: Play, last: Last, book: CharacterBook): TrailCard {
  const { card, roll } = last;
  const cards = (last.outcome.feature ?? []).map((f) => featureOf(book, f));
  return {
    card,
    ...(roll ? { roll } : {}),
    notes: outcomeNotes(p, last),
    ...(cards.length > 0 ? { features: { cards, by: last.by ?? p.character.name } } : {}),
  };
}

/**
 * 1手を、いまの場面に書き足す。場面を移ったら、次の場面を返す。
 * 移った先で戦闘が始まったら、始まりの知らせからあとは次の場面のもの
 */
function record(
  scene: TrailScene,
  [p, next]: [Play, Play],
  f: Footprint,
  book: CharacterBook,
): TrailScene | undefined {
  const moved = next.beatId !== p.beatId;
  const at = moved ? next.lines.indexOf(BATTLE_START) : -1;
  if (p.battle) {
    addLines(scene, at < 0 ? next.lines : next.lines.slice(0, at));
    addFeatures(scene, p, next, book);
  } else if (f.equip) scene.cards.push({ card: f.card, notes: next.lines });
  else if (next.last) scene.cards.push(cardOf(next, next.last, book));
  return moved ? sceneOf(next, p, at < 0 ? [] : next.lines.slice(at)) : undefined;
}

/** 足跡を、場面ごとにまとめる。book は戦闘の技と、初めの装備（#111）を引くのに使う */
export function trailOf(play: Play, book: CharacterBook): TrailScene[] {
  let p = restart(play, book);
  const scenes = [sceneOf(p, undefined, p.lines)];
  for (const f of play.footprints) {
    const next = stepOn(p, f, book);
    const scene = scenes.at(-1);
    const fresh = scene && record(scene, [p, next], f, book);
    if (fresh) scenes.push(fresh);
    p = next;
  }
  return scenes;
}

const END_WORD: Record<BattleEnd, string> = { win: '勝ち', lose: '負け', flee: '逃げた' };

/** 戦闘の終わり方の呼び方。終わっていなければ「途中」 */
export const endWord = (end: BattleEnd | undefined): string => (end ? END_WORD[end] : '途中');

/** Issue の本文に書く1場面。戦闘は「題（Nラウンド・勝ち）」にまとめる */
function sceneText(s: TrailScene): string {
  if (s.battle) {
    return `${s.title}（${String(s.battle.rounds.length)}ラウンド・${endWord(s.battle.end)}）`;
  }
  const cards = s.cards.map(({ card, roll }) =>
    roll ? `${card.name}［出目 ${String(roll.dice[0])}＋${String(roll.dice[1])}］` : card.name,
  );
  return cards.length > 0 ? `${s.title}（${cards.join('・')}）` : s.title;
}

/** Issue の本文に書く足跡（#106）：場面ごとに、出した札を並べる */
export const trailText = (scenes: TrailScene[]): string => scenes.map(sceneText).join(' → ');
