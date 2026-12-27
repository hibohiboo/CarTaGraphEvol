import { handOf, jobOf, originOf, statsOf, type Stats } from '../card/character.ts';
import { findKeepsakes, type FoundKeepsake } from '../card/keepsakes.ts';
import { findFeatures, type Found } from '../card/features.ts';
import type { Act, Card, Character, CharacterBook } from '../card/types.ts';
import type { Beat, Dealt, Outcome, Scenario, SceneCard } from '../scenario/types.ts';
import {
  advance,
  allyTurn,
  canUse,
  endOf,
  FLEE_COUNT,
  openBattle,
  memberAt,
  pcKey,
  pcsOf,
  pcTurn,
  refit,
  shift,
  spend,
  turnOf,
  type BattleEnd,
  type BattleState,
  type Frame,
} from './battle.ts';
import { metOf } from './companions.ts';
import { FATE, pendingOf, rollFate, routeTo, type Route } from './fate/fate.ts';
import { bonusOf, EQUIP_COUNT, startingGear, toggle, type Equip } from './gear.ts';
import { rollDice, type Dice } from './dice.ts';
import {
  actorOf,
  hurtTargets,
  membersOf,
  pickAtRandom,
  withMembers,
  type Member,
  type PickOne,
} from './members.ts';

export type { Dice } from './dice.ts';
export type { Found };

/** 足跡：出したカードと、そのときのシーン */
export interface Footprint {
  beatId: string;
  card: Card;
  /** 判定の出目（#58）。気づきから同じシーンを作り直すのに使う */
  dice?: Dice;
  /** 戦闘で狙った敵（#102） */
  target?: string;
  /** 指示する仲間の手（#109）なら、その仲間の id。card は行動をカードの形にしたもの */
  by?: string;
  /** 装備の付け外し（#111）なら、付けたか外したか。card は装備をカードの形にしたもの */
  equip?: 'on' | 'off';
  /** ランダムにひとりがダメージを受けたとき（#147）、その人のパーティーの中の位置 */
  who?: number;
}

/** 1回の遊びの状態 */
export interface Play {
  scenario: Scenario;
  character: Character;
  beatId: string;
  footprints: Footprint[];
  /** 直前に出したカードと、その結果（シーンの描写の前に見せる） */
  last?: Last;
  /** このシーンで出して、先へ進めなかったカード（同じシーンではもう出せない） */
  tried: string[];
  /** 配られて持っている仲間・持ち物のカード（#42）。シナリオの終わりまで持つ */
  held: Dealt[];
  /** 冒険者の基本の値（#72・#100）。判定で、出したシーンのカードの種類の能力値を足す */
  stats: Stats;
  /** いまの HP（#100）。受けたダメージだけ減り、0以下で倒れる。マイナスのまま持つ（#209） */
  hp: number;
  /** いまの MP（#100）。魔法に払う */
  mp: number;
  /** 持っている装備のカード（#111）。タグ「装備中」のカードを装備していて、ほかは袋に入っている */
  gear: Equip[];
  /**
   * しぼり（#54）：新しいシーンのカードを出したカードの id。そのカードから出てきたカードと白紙のカードだけを選ばせる。
   * 「見る」カードや相談のカードを出したときに付き、シーンを移るか、ほかのカードに戻ると外れる
   */
  focus?: string;
  /** 戦闘の最中なら、その状態（#102） */
  battle?: BattleState;
  /** 生死判定の最中なら（#209）、終わったあとの行き先と、失敗して運命のカードを待っているならその出目 */
  trial?: { route: Route; failed?: Dice };
  /** リーダーの生死（#209）。形は Member の fate */
  fate?: NonNullable<Member['fate']>;
  /** リーダーの手札のカードの id（#147）。パーティーで、だれのカードかを見分けるのに使う */
  cards?: string[];
  /** パーティーで遊ぶとき（#147）、リーダーのほかの冒険者。リーダーの分は、このいちばん上に持つ */
  followers?: Member[];
  /** 見つけた特徴（#161）。遊んでいるあいだは知らせず、結末で採るかを選ぶ */
  found?: Found[];
  /** 見つけた思い出のカード（#222） */
  keepsakes?: FoundKeepsake[];
  /** 直前の手から起きた戦闘の知らせ（#102）。メッセージの窓で読む */
  lines: string[];
  /** 知らせを読み進めたときの盤の様子（#115）。upto は lines の何行目までか */
  frames: Frame[];
}

/** 直前に出したカードの結果 */
export interface Last {
  card: Card;
  outcome: Outcome;
  /** 結果の文の、シナリオの中の場所（文を直すときに使う、#29） */
  at?: (string | number)[];
  /** 判定をしたとき（#42）。bonus は足した能力値（#72） */
  roll?: { dice: Dice; bonus: number; target: number; ok: boolean };
  /** HP が0になって倒れ、行き先が変わったとき（#42・#100）。パーティーなら、全員が倒れたとき（#147） */
  fell?: boolean;
  /** パーティーで遊ぶとき（#147）、カードを出した人の名前と、ダメージを受けた人の名前 */
  by?: string;
  hurtWho?: string[];
}

/** 結果のとおりに、カードを失い、手に入れる（#63）。もう持っているカードは重ねない */
function exchange(held: Dealt[], outcome: Outcome): Dealt[] {
  const lose = outcome.lose ?? [];
  const kept = held.filter((h) => !lose.includes(h.card.id));
  const fresh = (outcome.gain ?? []).filter((g) => !kept.some((h) => h.card.id === g.card.id));
  return [...kept, ...fresh];
}

/** 装備のカードを手に入れる（#111）。袋に入る。もう持っているカードは重ねない */
const obtain = (gear: Equip[], got: Equip[]): Equip[] => [
  ...gear,
  ...got.filter((g) => !gear.some((x) => x.id === g.id)),
];

/** シーンに入る：そのシーンで配られるカードを持つ（#42） */
function enter(play: Play, beatId: string): Play {
  const deal = play.scenario.beats[beatId]?.deal ?? [];
  const fresh = deal.filter((d) => !play.held.some((h) => h.card.id === d.card.id));
  return fight({ ...unfocus(play), beatId, tried: [], held: [...play.held, ...fresh] });
}

/** 戦闘が始まったときの知らせ（#102）。足跡でシーンを分けるのにも使う（#106） */
export const BATTLE_START = '戦闘が始まった';

/** 戦闘が終わったときの知らせ（#102） */
export const END_LINE: Record<BattleEnd, string> = {
  win: '戦いに勝った',
  lose: '戦いに敗れた……',
  flee: '逃げ出した',
};

/** 戦闘のシーンに入ったら、戦闘を始める（#102）。冒険者の手番が来るまで進める */
function fight(play: Play): Play {
  const spec = currentBeat(play).battle;
  if (!spec) return play;
  const allies = metOf(play.scenario, play.held).flatMap((m) =>
    m.companion.battle
      ? [
          {
            id: m.id,
            name: m.companion.name,
            battle: m.companion.battle,
            ...(m.companion.command ? { command: true } : {}),
          },
        ]
      : [],
  );
  // パーティーの冒険者はみな戦う（#147）。倒れている人も並ぶが、手番は来ない
  const heroes = membersOf(play).map((m) => ({ name: m.character.name, hp: m.hp, ...fighting(m) }));
  const opened = openBattle(spec, heroes, allies);
  const { b, lines, frames } = advance(opened);
  // 「戦闘が始まった」を読んでから、盤を出す
  return settle(play, b, [BATTLE_START, ...lines], [{ upto: 1, b: opened }, ...shift(frames, 1)]);
}

/** 装備を入れた、HP・MP の最大（#111）。パーティーのひとり（#147）にも使う */
export function maxOf(m: { stats: Stats; gear: Equip[] }): { hp: number; mp: number } {
  const bonus = bonusOf(m.gear);
  return { hp: m.stats.hp + bonus.hp, mp: m.stats.mp + bonus.mp };
}

/** 戦闘での冒険者の値（#111）：装備を入れた HP の最大・速さ・守り・力。パーティーのひとりにも使う（#147） */
function fighting(m: { stats: Stats; gear: Equip[] }): {
  maxHp: number;
  speed: number;
  guard: number;
  power: number;
} {
  const bonus = bonusOf(m.gear);
  return {
    maxHp: maxOf(m).hp,
    speed: Math.max(m.stats.speed + bonus.speed, 1),
    guard: bonus.guard,
    power: bonus.power,
  };
}

/**
 * 戦闘の手のあと：HP を写し、勝敗がついていれば行き先へ移る（#102）。
 * frames の行の数は lines の中で数え、これまでの知らせの後ろに付ける（#115）
 */
function settle(play: Play, b: BattleState, lines: string[], frames: Frame[]): Play {
  const pcs = pcsOf(b);
  const members = membersOf(play).map((m, i) => ({ ...m, hp: pcs[i]?.hp ?? m.hp }));
  const next = {
    ...withMembers(play, members),
    lines: [...play.lines, ...lines],
    frames: [...play.frames, ...shift(frames, play.lines.length)],
  };
  const end = endOf(b);
  return end ? finish(next, end) : { ...next, battle: b };
}

/** 戦闘を終えて、勝敗の行き先へ移る（#102） */
function finish(play: Play, end: BattleEnd): Play {
  const spec = currentBeat(play).battle;
  const { battle: _, ...rest } = play;
  // 終わり方で見つかる特徴は、パーティーの全員が見つける（#201）
  const found = membersOf(play).reduce(
    (seen, _member, by) => findFeatures(seen, spec?.feature?.[end], by).found,
    play.found,
  );
  const lines = [...rest.lines, END_LINE[end]];
  return arrive(
    { ...rest, lines, ...(found ? { found } : {}) },
    { to: spec?.[end], dead: spec?.dead?.[end], wiped: spec?.wiped },
  );
}

/**
 * 続くシーンへ移る。命の危険があるシナリオで、倒れて生死の決まっていない人がいれば、先に生死判定をする（#209）。
 * 行き先が無いか今のシーンなら、とどまる
 */
function arrive(play: Play, route: Route): Play {
  const members = membersOf(play);
  if (play.scenario.deadly && pendingOf(members) !== undefined) {
    return { ...play, trial: { route } };
  }
  const to = routeTo(members, route);
  return to === undefined || to === play.beatId ? play : enter(play, to);
}

/**
 * 生死判定を1回振る（#209）。失敗しても、運命のカードが残っていれば待つ。待っているところで振ると、運命のカードを使う。
 * 生死が決まったら、次の人の判定か、続くシーンへ進む
 */
export function playFate(play: Play, dice: () => Dice = rollDice): Play {
  const { trial, last: _, ...base } = play;
  const members = membersOf(play);
  const at = pendingOf(members);
  const who = at === undefined ? undefined : members[at];
  if (!trial || !who) return play;
  const d = dice();
  const rolled = rollFate(who, d, trial.failed !== undefined);
  const next: Play = {
    ...withMembers(
      base,
      members.map((m, i) => (i === at ? rolled.member : m)),
    ),
    footprints: [...play.footprints, stepOf(play, FATE, d)],
    lines: rolled.lines,
    frames: [],
  };
  return rolled.end === 'wait'
    ? { ...next, trial: { ...trial, failed: d } }
    : arrive(next, trial.route);
}

/** しぼりを外して、いつもの手札に戻る（#54） */
export function unfocus(play: Play): Play {
  const { focus: _, ...rest } = play;
  return rest;
}

/**
 * とどまったあとのしぼり（#54）：出したカードから新しいカードが出てくれば、そのカードにしぼる。
 * しぼった中のカードを出したなら、しぼったまま。ほかのカードなら外す
 */
function focusAfter(play: Play, card: Card): string | undefined {
  const scene = currentBeat(play).sceneCards;
  if (scene.some((c) => c.after === card.id)) return card.id;
  const inFocus = scene.some((c) => c.after === play.focus && c.card.id === card.id);
  return play.focus !== undefined && inFocus ? play.focus : undefined;
}

/** 基本の値を渡さないとき（テストなど）の値 */
const PLAIN: Stats = { abilities: {}, hp: 3, mp: 0, speed: 6 };

/**
 * 遊びを始める。stats は冒険者の基本の値（card/character.ts の statsOf）、
 * gear は初めの装備（game/gear.ts の startingGear、#111）。HP・MP は装備を入れて満タンで始める（#100）
 */
export function startPlay(
  scenario: Scenario,
  character: Character,
  stats: Stats = PLAIN,
  gear: Equip[] = [],
  party: Pick<Play, 'cards' | 'followers'> = {},
): Play {
  const play: Play = {
    scenario,
    character,
    beatId: scenario.start,
    footprints: [],
    tried: [],
    held: [],
    stats,
    hp: 0,
    mp: 0,
    gear,
    lines: [],
    frames: [],
    ...party,
  };
  const max = maxOf(play);
  return enter({ ...play, hp: max.hp, mp: max.mp }, scenario.start);
}

/** 冒険者の基本の値と初めの装備で、遊びを始める（アプリ・気づきの作り直し・足跡で同じ始め方にする） */
export const beginPlay = (scenario: Scenario, book: CharacterBook, ch: Character): Play =>
  startPlay(scenario, ch, statsOf(book, ch), startingGear(book, ch));

/** パーティーのひとりを、基本の値と初めの装備で、HP・MP を満タンにして作る（#147） */
export function memberOf(book: CharacterBook, ch: Character): Member {
  const stats = statsOf(book, ch);
  const gear = startingGear(book, ch);
  const max = maxOf({ stats, gear });
  return { character: ch, stats, gear, ...max, cards: handOf(book, ch).map((c) => c.id) };
}

/**
 * パーティーで遊びを始める（#147）。先頭がリーダー。1人なら beginPlay と同じ。
 * 2人以上なら、だれのカードかを見分けられるように、全員の手札のカードを覚える
 */
export function beginParty(scenario: Scenario, book: CharacterBook, party: Character[]): Play {
  const [lead, ...rest] = party;
  if (!lead) throw new Error('パーティーに冒険者がいません');
  if (rest.length === 0) return beginPlay(scenario, book, lead);
  return startPlay(scenario, lead, statsOf(book, lead), startingGear(book, lead), {
    cards: memberOf(book, lead).cards ?? [],
    followers: rest.map((ch) => memberOf(book, ch)),
  });
}

/** 同じパーティーで、始めから遊び直す（足跡をなぞるとき。#147） */
export const restart = (play: Play, book: CharacterBook): Play =>
  beginParty(
    play.scenario,
    book,
    membersOf(play).map((m) => m.character),
  );

/** 配られて持っているカードか（仲間・持ち物） */
export const isHeld = (play: Play, card: Card): boolean =>
  play.held.some((h) => h.card.id === card.id);

export function currentBeat(play: Play): Beat {
  const beat = play.scenario.beats[play.beatId];
  if (!beat) throw new Error(`シーン "${play.beatId}" がありません`);
  return beat;
}

/** カードを出したとき、シーンがどう応じるか：シーンのカード → カードそのもの → 種類 */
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
 * シーンのカードが、いま出ているか。after のカードをこのシーンで出していれば出てくる（#44）。
 * when があれば、持っているカード（having：仲間・持ち物の id）で決まる（#63）
 */
export function isOpen(scene: SceneCard, tried: string[], having: string[] = []): boolean {
  if (scene.after !== undefined && !tried.includes(scene.after)) return false;
  const { has = [], lacks = [] } = scene.when ?? {};
  return has.every((id) => having.includes(id)) && !lacks.some((id) => having.includes(id));
}

/** 持っている仲間・持ち物のカードの id */
export const havingOf = (held: Dealt[]): string[] => held.map((h) => h.card.id);

/**
 * 結果と、それがシーンの中のどこに書かれているか（シーンからの道のり。文を直すときに使う、#29）。
 * 応じる順は、ここだけに書く。配られたカード（仲間・持ち物、held）には、種類では応じない（#42）。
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
 * 自分のカードを、このシーンで出せるか（#37）。シーンのカード・カードごとの結果・カードの種類ごとの結果のどれかに当たるカードだけを出せる。
 */
export const answers = (beat: Beat, card: Card, held = false): boolean =>
  responder(beat, card, held) !== undefined;

const STAY: Outcome = { text: ['それでは、何も変わらなかった。'], from: 'seed' };

/** 判定を済ませた結果。at は結果の文のシナリオの中の場所（無ければ undefined） */
interface Judged {
  outcome: Outcome;
  at: Last['at'];
  roll?: Last['roll'];
}

/**
 * 判定（#42）：判定のある結果なら 2d6 を振って、出したカードの種類の能力値（bonus、#72）を足す。
 * 目標に届かなければ、失敗の結果と、その場所になる。判定の無い結果は、そのまま返す。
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

/**
 * シーンがどう応じるかを選び（結果が無ければ何も変わらない）、判定のある結果なら判定する。
 * 判定に足すのは、カードを出す人（actor。#147）の能力値
 */
function respondTo(play: Play, card: Card, actor: Member, dice: () => Dice): Judged {
  const r = responder(currentBeat(play), card, isHeld(play, card), play.tried, havingOf(play.held));
  const at = r && ['beats', play.beatId, ...r.at];
  return judge(r?.outcome ?? STAY, at, actor.stats.abilities[card.kind] ?? 0, dice);
}

/** ダメージを受けたあと（#42・#100・#147） */
interface Wounded {
  members: Member[];
  /** ダメージを受けた人の位置 */
  hit: number[];
  fell: boolean;
  route: Route;
}

/**
 * ダメージを受ける（#42・#100）。受ける人は hurtTargets で決める（#147）。
 * 全員の HP が0以下になったら倒れ（fell）、行き先はシナリオの決めたシーンになる
 */
function wound(play: Play, outcome: Outcome, actor: number, pick: PickOne): Wounded {
  const taken = outcome.hurt ?? 0;
  const before = membersOf(play);
  const hit = hurtTargets(before, outcome, actor, pick);
  const members = before.map((m, i) => (hit.includes(i) ? { ...m, hp: m.hp - taken } : m));
  const limit = play.scenario.limit;
  const fell = limit !== undefined && taken > 0 && members.every((m) => m.hp <= 0);
  return { members, hit, fell, route: fell ? limit : { to: outcome.to } };
}

/** 直前に出したカードの結果。値の無い項目は作らない。パーティーなら、出した人と受けた人の名前も（#147） */
function lastOf(card: Card, { outcome, at, roll }: Judged, w: Wounded, actor: number): Last {
  const party = w.members.length > 1;
  const name = (i: number) => w.members[i]?.character.name ?? '';
  return {
    card,
    outcome,
    ...(at ? { at } : {}),
    ...(roll ? { roll } : {}),
    ...(w.fell ? { fell: true } : {}),
    ...(party ? { by: name(actor) } : {}),
    ...(party && w.hit.length > 0 ? { hurtWho: w.hit.map(name) } : {}),
  };
}

/** 行き先が無いか今のシーンなら、とどまって出したカードを覚える（しぼりも決め直す、#54）。ほかのシーンなら移る */
function land(play: Play, next: Play, card: Card, route: Route): Play {
  if (route.to !== undefined && route.to !== play.beatId) return arrive(next, route);
  const focus = focusAfter(play, card);
  const stay = { ...unfocus(next), tried: [...play.tried, card.id] };
  return arrive(focus === undefined ? stay : { ...stay, focus }, {});
}

/** カードを出した1手の足跡。判定の出目と、ランダムにダメージを受けた人を残す（気づきから作り直すため） */
const footOf = (play: Play, card: Card, judged: Judged, w: Wounded): Footprint => ({
  beatId: play.beatId,
  card,
  ...(judged.roll ? { dice: judged.roll.dice } : {}),
  ...(judged.outcome.hurtWho === 'random' && w.hit[0] !== undefined ? { who: w.hit[0] } : {}),
});

/**
 * カードを出す。判定のある結果なら判定し（judge。dice はテストで出目を決めるため）、失敗なら失敗の結果になる。
 * ダメージを受け、HP が0になったら、シナリオの決めたシーンへ行く（#42・#100）。
 */
export function playCard(
  play: Play,
  card: Card,
  dice: () => Dice = rollDice,
  pick: PickOne = pickAtRandom,
): Play {
  if (play.battle || play.trial) return play;
  const members = membersOf(play);
  const actor = actorOf(members, card);
  const who = actor === undefined ? undefined : members[actor];
  if (actor === undefined || !who) return play;
  const judged = respondTo(play, card, who, dice);
  const w = wound(play, judged.outcome, actor, pick);
  const next: Play = {
    ...withMembers(play, w.members),
    footprints: [...play.footprints, footOf(play, card, judged, w)],
    last: lastOf(card, judged, w, actor),
    lines: [],
    frames: [],
    held: exchange(play.held, judged.outcome),
    gear: obtain(play.gear, judged.outcome.equip ?? []),
    ...findFeatures(play.found, judged.outcome.feature, actor),
    ...findKeepsakes(play.keepsakes, judged.outcome.keepsake, actor),
  };
  return land(play, next, card, w.route);
}

/**
 * 選んだ手の盤の様子（#115）：読み始めは手の前、手の知らせを読み終えたら手のあと、
 * そのあとは敵と仲間の手番ごと
 */
const framesOf = (
  before: BattleState,
  turn: { b: BattleState; lines: string[] },
  after: Frame[],
) => [
  { upto: 0, b: before },
  { upto: turn.lines.length, b: turn.b },
  ...shift(after, turn.lines.length),
];

/** 戦闘で、いま冒険者の手番なら、その戦う者と、パーティーの中の位置とその人（#147） */
function pcTurnOf(play: Play) {
  const b = play.battle;
  const pc = b && turnOf(b);
  const at = pc && memberAt(pc.key);
  const member = at === undefined ? undefined : membersOf(play)[at];
  return b && pc && at !== undefined && member ? { b, pc, at, member } : undefined;
}

/** 冒険者 key の手番に、逃げる（#102）。逃げられない戦闘なら、何も変わらない */
function flee(play: Play, b: BattleState, key: string): Play {
  if (!canFlee(play)) return play;
  const { last: _, ...base } = play;
  const away = spend(b, key, FLEE_COUNT);
  const fled = {
    ...base,
    footprints: [...play.footprints, stepOf(play, FLEE)],
    lines: [],
    frames: [{ upto: 0, b: away }],
  };
  return finish({ ...fled, battle: away }, 'flee');
}

/** 逃げる（#102）。戦闘に逃げた行き先（flee）があるときだけ */
export const FLEE: Card = { id: 'flee', name: '逃げる', kind: '身軽', text: '戦いから逃げ出す。' };

/** いまの戦闘から逃げられるか（#102） */
export const canFlee = (play: Play): boolean =>
  play.battle !== undefined && currentBeat(play).battle?.flee !== undefined;

/** 戦闘の1手を足跡に残す（#102） */
const stepOf = (play: Play, card: Card, dice?: Dice, target?: string): Footprint => ({
  beatId: play.beatId,
  card: { id: card.id, name: card.name, kind: card.kind, text: card.text },
  ...(dice ? { dice } : {}),
  ...(target === undefined ? {} : { target }),
});

/**
 * 戦闘で、冒険者の手番に技を出す（#102）。act が 'flee' なら逃げる。
 * 出せない技（MP が足りない・払う HP で倒れる）は、何も変わらない。
 * そのあと、勝敗がつくか、また冒険者の手番が来るまで、敵と仲間の手番を進める
 */
export function playAct(
  play: Play,
  act: Act | 'flee',
  target?: string,
  dice: () => Dice = rollDice,
): Play {
  const t = pcTurnOf(play);
  if (!t) return play;
  const { b, pc, at, member } = t;
  const members = membersOf(play);
  const { last: _, ...base } = play;
  if (act === 'flee') return flee(play, b, pc.key);
  if (!canUse(act, member.mp, pc.hp)) return play;
  const turn = pcTurn(b, pc, act, member.stats.abilities[act.kind] ?? 0, dice, target);
  const after = advance(turn.b);
  // MP は、技を出した冒険者が払う（#147）
  const paid = members.map((m, i) => (i === at ? { ...m, mp: m.mp - (act.mp ?? 0) } : m));
  const next: Play = {
    ...withMembers(base, paid),
    footprints: [...play.footprints, stepOf(play, act, turn.dice, target)],
    lines: [],
    frames: [],
  };
  return settle(next, after.b, [...turn.lines, ...after.lines], framesOf(b, turn, after.frames));
}

/**
 * 戦闘で、指示する仲間（#109）の手番に、行動を選ぶ。by は仲間の id、name は行動の名前。
 * 手番でない・出せない行動なら、何も変わらない。そのあとは playAct と同じく進める
 */
export function playMove(play: Play, by: string, name: string, target?: string): Play {
  const b = play.battle;
  const turn = b && allyTurn(b, `ally:${by}`, name, target);
  if (!turn) return play;
  const after = advance(turn.b);
  const { last: _, ...base } = play;
  const card: Card = { id: name, name, kind: '力', text: '' };
  const step: Footprint = {
    ...stepOf(play, card, undefined, target),
    by,
  };
  const move = turnOf(b)?.moves.find((m) => m.name === name);
  const next: Play = {
    ...base,
    footprints: [...play.footprints, step],
    lines: [],
    frames: [],
    // 指示した行動で見つかる特徴は、リーダーが見つける（#201）
    ...findFeatures(play.found, move?.feature, 0),
  };
  return settle(next, after.b, [...turn.lines, ...after.lines], framesOf(b, turn, after.frames));
}

/** 装備の付け外しの知らせ（#111） */
const equipLine = (g: Equip, on: boolean): string =>
  on ? `「${g.name}」を装備した` : `「${g.name}」を袋にしまった`;

/**
 * 装備を付ける（on）か、外して袋へ入れる（off、#111）。付けられない・外せないなら、何も変わらない。
 * 戦闘の外ならいつでもでき、手番は使わない。戦闘の中では、冒険者の手番にカウントを払い（EQUIP_COUNT）、
 * そのあとは playAct と同じく進める。HP・MP は、新しい最大を超えない
 */
export function playEquip(play: Play, id: string, on: boolean): Play {
  const gear = toggle(play.gear, id, on);
  const g = play.gear.find((x) => x.id === id);
  const b = play.battle;
  // 装備は、いまはリーダーの分だけ付け外しする（#147）。戦闘ではリーダーの手番に
  if (!gear || !g || play.trial || (b && turnOf(b)?.key !== pcKey(0))) return play;
  const { last: _, ...base } = play;
  const card: Card = { id: g.id, name: g.name, kind: '力', text: g.text };
  const step: Footprint = { ...stepOf(play, card), equip: on ? 'on' : 'off' };
  const worn: Play = {
    ...base,
    gear,
    footprints: [...play.footprints, step],
    lines: [],
    frames: [],
  };
  const max = maxOf(worn);
  const next = { ...worn, hp: Math.min(play.hp, max.hp), mp: Math.min(play.mp, max.mp) };
  if (!b) return { ...next, lines: [equipLine(g, on)] };
  const fitted = refit(spend(b, pcKey(0), EQUIP_COUNT), pcKey(0), fighting(next));
  const after = advance(fitted);
  const frames = framesOf(b, { b: fitted, lines: [equipLine(g, on)] }, after.frames);
  return settle(next, after.b, [equipLine(g, on), ...after.lines], frames);
}

/** 文の中の {名前}・{生まれ}・{職業} を、キャラクターのものに置き換える */
export function fillText(text: string, book: CharacterBook, ch: Character): string {
  return text
    .replaceAll('{名前}', ch.name)
    .replaceAll('{生まれ}', originOf(book, ch).name)
    .replaceAll('{職業}', jobOf(book, ch).name);
}
