import { jobOf, traitOf, type Stats } from '../card/character.ts';
import type { Card, Character, CharacterBook } from '../card/types.ts';
import type { Beat, Dealt, Outcome, Scenario, SceneCard } from '../scenario/types.ts';

/** 足跡：出した札と、そのときの場面 */
export interface Footprint {
  beatId: string;
  card: Card;
  /** 判定の出目（#58）。気づきから同じ場面を作り直すのに使う */
  dice?: Dice;
}

/** 1回の遊びの状態 */
export interface Play {
  scenario: Scenario;
  character: Character;
  beatId: string;
  footprints: Footprint[];
  /** 直前に出した札と、その結果（場面の文の前に見せる） */
  last?: Last;
  /** この場面で出して、先へ進めなかった札（同じ場面ではもう出せない） */
  tried: string[];
  /** 配られて持っている仲間・持ち物の札（#42）。シナリオの終わりまで持つ */
  held: Dealt[];
  /** 冒険者の基本の値（#72・#100）。判定で、出した場面の札の系統の能力値を足す */
  stats: Stats;
  /** いまの HP（#100）。受けたダメージだけ減り、0で倒れる */
  hp: number;
  /** いまの MP（#100）。魔法に払う */
  mp: number;
  /**
   * しぼり（#54）：新しい場面の札を出した札の id。その札から出てきた札と白紙の札だけを選ばせる。
   * 「見る」札や相談の札を出したときに付き、場面を移るか、ほかの札に戻ると外れる
   */
  focus?: string;
}

/** 2d6 の出目 */
export type Dice = [number, number];

/** 直前に出した札の結果 */
export interface Last {
  card: Card;
  outcome: Outcome;
  /** 応えの文の、シナリオの中の場所（文を直すときに使う、#29） */
  at?: (string | number)[];
  /** 判定をしたとき（#42）。bonus は足した能力値（#72） */
  roll?: { dice: Dice; bonus: number; target: number; ok: boolean };
  /** HP が0になって倒れ、行き先が変わったとき（#42・#100） */
  fell?: boolean;
}

/** 応えで、札を手放し、手に入れる（#63）。もう持っている札は重ねない */
function exchange(held: Dealt[], outcome: Outcome): Dealt[] {
  const lose = outcome.lose ?? [];
  const kept = held.filter((h) => !lose.includes(h.card.id));
  const fresh = (outcome.gain ?? []).filter((g) => !kept.some((h) => h.card.id === g.card.id));
  return [...kept, ...fresh];
}

/** 場面に入る：その場面で配られる札を持つ（#42） */
function enter(play: Play, beatId: string): Play {
  const deal = play.scenario.beats[beatId]?.deal ?? [];
  const fresh = deal.filter((d) => !play.held.some((h) => h.card.id === d.card.id));
  return { ...unfocus(play), beatId, tried: [], held: [...play.held, ...fresh] };
}

/** しぼりを外して、いつもの手札に戻る（#54） */
export function unfocus(play: Play): Play {
  const { focus: _, ...rest } = play;
  return rest;
}

/**
 * とどまったあとのしぼり（#54）：出した札から新しい札が出てくれば、その札にしぼる。
 * しぼった中の札を出したなら、しぼったまま。ほかの札なら外す
 */
function focusAfter(play: Play, card: Card): string | undefined {
  const scene = currentBeat(play).sceneCards;
  if (scene.some((c) => c.after === card.id)) return card.id;
  const inFocus = scene.some((c) => c.after === play.focus && c.card.id === card.id);
  return play.focus !== undefined && inFocus ? play.focus : undefined;
}

/** 基本の値を渡さないとき（テストなど）の値 */
const PLAIN: Stats = { abilities: {}, hp: 3, mp: 0 };

/**
 * 遊びを始める。stats は冒険者の基本の値（card/character.ts の statsOf）。
 * HP・MP は満タンで始める（#100）
 */
export function startPlay(scenario: Scenario, character: Character, stats: Stats = PLAIN): Play {
  const play: Play = {
    scenario,
    character,
    beatId: scenario.start,
    footprints: [],
    tried: [],
    held: [],
    stats,
    hp: stats.hp,
    mp: stats.mp,
  };
  return enter(play, scenario.start);
}

/** 配られて持っている札か（仲間・持ち物） */
export const isHeld = (play: Play, card: Card): boolean =>
  play.held.some((h) => h.card.id === card.id);

export function currentBeat(play: Play): Beat {
  const beat = play.scenario.beats[play.beatId];
  if (!beat) throw new Error(`場面 "${play.beatId}" がありません`);
  return beat;
}

/** 札を出したとき、場面がどう応えるか：場面の札 → 札そのもの → 系統 */
export function respond(
  beat: Beat,
  card: Card,
  held = false,
  tried: string[] = [],
  having: string[] = [],
): Outcome | undefined {
  return responder(beat, card, held, tried, having)?.outcome;
}

/**
 * 場面の札が、いま出ているか。after の札をこの場面で出していれば出てくる（#44）。
 * when があれば、持っている札（having：仲間・持ち物の id）で決まる（#63）
 */
export function isOpen(scene: SceneCard, tried: string[], having: string[] = []): boolean {
  if (scene.after !== undefined && !tried.includes(scene.after)) return false;
  const { has = [], lacks = [] } = scene.when ?? {};
  return has.every((id) => having.includes(id)) && !lacks.some((id) => having.includes(id));
}

/** 持っている仲間・持ち物の札の id */
export const havingOf = (held: Dealt[]): string[] => held.map((h) => h.card.id);

/**
 * 応えと、それが場面の中のどこに書かれているか（場面からの道のり。文を直すときに使う、#29）。
 * 応える順は、ここだけに書く。配られた札（仲間・持ち物、held）には、系統では応えない（#42）。
 */
export function responder(
  beat: Beat,
  card: Card,
  held = false,
  tried: string[] = [],
  having: string[] = [],
): { outcome: Outcome; at: (string | number)[] } | undefined {
  const i = beat.sceneCards.findIndex((c) => c.card.id === card.id && isOpen(c, tried, having));
  const scene = beat.sceneCards[i];
  if (scene) return { outcome: scene.outcome, at: ['sceneCards', i, 'outcome'] };
  const byCard = beat.byCard[card.id];
  if (byCard) return { outcome: byCard, at: ['byCard', card.id] };
  if (held) return undefined;
  const byKind = beat.byKind[card.kind];
  if (byKind) return { outcome: byKind, at: ['byKind', card.kind] };
  return undefined;
}

/**
 * 自分の札を、この場面で出せるか（#37）。場面の札・札への応え・系統への応えのどれかに当たる札だけを出せる。
 */
export const answers = (beat: Beat, card: Card, held = false): boolean =>
  responder(beat, card, held) !== undefined;

const d6 = (): number => Math.floor(Math.random() * 6) + 1;
const rollDice = (): Dice => [d6(), d6()];

const STAY: Outcome = { text: ['それでは、何も変わらなかった。'], from: 'seed' };

/** 判定を済ませた応え。at は応えの文のシナリオの中の場所（無ければ undefined） */
interface Judged {
  outcome: Outcome;
  at: Last['at'];
  roll?: Last['roll'];
}

/**
 * 判定（#42）：判定のある応えなら 2d6 を振って、出した札の系統の能力値（bonus、#72）を足す。
 * 目標に届かなければ、失敗の応えと、その場所になる。判定の無い応えは、そのまま返す。
 */
function judge(outcome: Outcome, at: Last['at'], bonus: number, dice: () => Dice): Judged {
  if (!outcome.roll) return { outcome, at };
  const d = dice();
  const { target, failure } = outcome.roll;
  const ok = d[0] + d[1] + bonus >= target;
  const roll = { dice: d, bonus, target, ok };
  return ok
    ? { outcome, at, roll }
    : { outcome: failure, at: at && [...at, 'roll', 'failure'], roll };
}

/** 場面がどう応えるかを選び（応えが無ければ何も変わらない）、判定のある応えなら判定する */
function respondTo(play: Play, card: Card, dice: () => Dice): Judged {
  const r = responder(currentBeat(play), card, isHeld(play, card), play.tried, havingOf(play.held));
  const at = r && ['beats', play.beatId, ...r.at];
  return judge(r?.outcome ?? STAY, at, play.stats.abilities[card.kind] ?? 0, dice);
}

/** ダメージを受ける（#42・#100）。HP が0になったら倒れ（fell）、行き先はシナリオの決めた場面になる */
function wound(play: Play, outcome: Outcome): { hp: number; fell: boolean; to?: string } {
  const taken = outcome.hurt ?? 0;
  const hp = Math.max(play.hp - taken, 0);
  const limit = play.scenario.limit;
  const fell = limit !== undefined && taken > 0 && hp === 0;
  return { hp, fell, to: fell ? limit.to : outcome.to };
}

/** 直前に出した札の結果。値の無い項目は作らない */
function lastOf(card: Card, { outcome, at, roll }: Judged, fell: boolean): Last {
  return {
    card,
    outcome,
    ...(at ? { at } : {}),
    ...(roll ? { roll } : {}),
    ...(fell ? { fell } : {}),
  };
}

/** 行き先が無いか今の場面なら、とどまって出した札を覚える（しぼりも決め直す、#54）。ほかの場面なら移る */
function land(play: Play, next: Play, card: Card, to: string | undefined): Play {
  if (to !== undefined && to !== play.beatId) return enter(next, to);
  const focus = focusAfter(play, card);
  const stay = { ...unfocus(next), tried: [...play.tried, card.id] };
  return focus === undefined ? stay : { ...stay, focus };
}

/**
 * 札を出す。判定のある応えなら判定し（judge。dice はテストで出目を決めるため）、失敗なら失敗の応えになる。
 * ダメージを受け、HP が0になったら、シナリオの決めた場面へ行く（#42・#100）。
 */
export function playCard(play: Play, card: Card, dice: () => Dice = rollDice): Play {
  const judged = respondTo(play, card, dice);
  const { hp, fell, to } = wound(play, judged.outcome);
  const step: Footprint = {
    beatId: play.beatId,
    card,
    ...(judged.roll ? { dice: judged.roll.dice } : {}),
  };
  const next: Play = {
    ...play,
    footprints: [...play.footprints, step],
    last: lastOf(card, judged, fell),
    hp,
    held: exchange(play.held, judged.outcome),
  };
  return land(play, next, card, to);
}

/** 文の中の {名前}・{生まれ}・{職業} を、キャラクターのものに置き換える */
export function fillText(text: string, book: CharacterBook, ch: Character): string {
  return text
    .replaceAll('{名前}', ch.name)
    .replaceAll('{生まれ}', traitOf(book.origins, ch.origin).name)
    .replaceAll('{職業}', jobOf(book, ch).name);
}
