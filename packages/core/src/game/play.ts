import { bonusFor, handOf, jobOf, originOf, statsOf, type Stats } from '../card/character.ts';
import { findKeepsakes, type FoundKeepsake } from '../card/keepsakes.ts';
import { findFeatures, type Found } from '../card/features.ts';
import type { Act, Birth, Card, Character, CharacterBook, Kind } from '../card/types.ts';
import type { Beat, Dealt, Outcome, Scenario, SceneCard } from '../scenario/types.ts';
import {
  advanceToPlayerTurn,
  allyTurn,
  canUse,
  battleEndOf,
  FLEE_COUNT,
  openBattle,
  memberIndexOf,
  pcKey,
  pcsOf,
  pcTurn,
  refit,
  shiftFrames,
  spendCount,
  turnOf,
  type BattleEnd,
  type BattleState,
  type Frame,
} from './battle.ts';
import { metOf } from './companions.ts';
import { FATE, nextPendingFate, rollFate, routeTo, type Route } from './fate/fate.ts';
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

export interface Footprint {
  /** 出したときのシナリオ。GM があとで直しても、なぞった結果が変わらないように持つ（#340） */
  scenario: Scenario;
  beatId: string;
  card: Card;
  /** 気づきから同じシーンを作り直すのに使う（#58） */
  dice?: Dice;
  target?: string;
  /** 指示した仲間の id。card は、行動をカードの形にしたもの */
  by?: string;
  /** card は、装備をカードの形にしたもの */
  equip?: 'on' | 'off';
  /** ランダムにダメージを受けた人の、パーティーの中の位置 */
  who?: number;
}

export interface Play {
  scenario: Scenario;
  /** 遊び始めたときのシナリオ。なぞり直すときの始まりに使う（#340） */
  opened: Scenario;
  character: Character;
  beatId: string;
  footprints: Footprint[];
  last?: Last;
  /** 先へ進めなかったカード。同じシーンでは、もう出せない */
  tried: string[];
  held: Dealt[];
  stats: Stats;
  /** 倒れてもマイナスのまま持つ（#209） */
  hp: number;
  mp: number;
  gear: Equip[];
  /** 新しい行動カードを出したカードの id。そこから出てきたカードと白紙のカードだけを選ばせる（#54） */
  focus?: string;
  battle?: BattleState;
  trial?: { route: Route; failed?: Dice };
  fate?: NonNullable<Member['fate']>;
  /** リーダーの手札のカードの id。だれのカードかを見分けるのに使う */
  cards?: string[];
  followers?: Member[];
  /** 遊んでいるあいだは知らせず、結末で採るかを選ぶ（#161） */
  found?: Found[];
  keepsakes?: FoundKeepsake[];
  notices: string[];
  frames: Frame[];
}

export interface Last {
  card: Card;
  outcome: Outcome;
  /** 文を直すときに使う、シナリオの中の場所（#29） */
  at?: (string | number)[];
  roll?: { dice: Dice; bonus: number; target: number; ok: boolean; birth?: string };
  /** パーティーなら、全員が倒れたとき */
  fell?: boolean;
  /** パーティーで遊ぶときだけ付ける */
  by?: string;
  hurtWho?: string[];
}

function exchange(held: Dealt[], outcome: Outcome): Dealt[] {
  const lose = outcome.lose ?? [];
  const kept = held.filter((h) => !lose.includes(h.card.id));
  const fresh = (outcome.gain ?? []).filter((g) => !kept.some((h) => h.card.id === g.card.id));
  return [...kept, ...fresh];
}

const obtain = (gear: Equip[], got: Equip[]): Equip[] => [
  ...gear,
  ...got.filter((g) => !gear.some((x) => x.id === g.id)),
];

function enter(play: Play, beatId: string): Play {
  const deal = play.scenario.beats[beatId]?.deal ?? [];
  const fresh = deal.filter((d) => !play.held.some((h) => h.card.id === d.card.id));
  return startBattleIfAny({ ...unfocus(play), beatId, tried: [], held: [...play.held, ...fresh] });
}

/** 足跡でシーンを分けるのにも使う（#106） */
export const BATTLE_START = '戦闘が始まった';

export const END_LINE: Record<BattleEnd, string> = {
  win: '戦いに勝った',
  lose: '戦いに敗れた……',
  flee: '逃げ出した',
};

function startBattleIfAny(play: Play): Play {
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
  const heroes = membersOf(play).map((m) => ({
    name: m.character.name,
    hp: m.hp,
    ...battleStatsOf(m),
  }));
  const opened = openBattle(spec, heroes, allies);
  const { b, lines, frames } = advanceToPlayerTurn(opened);
  // 「戦闘が始まった」を読んでから、ボードを出す
  return settle(
    play,
    b,
    [BATTLE_START, ...lines],
    [{ upto: 1, b: opened }, ...shiftFrames(frames, 1)],
  );
}

export function maxVitalsOf(m: { stats: Stats; gear: Equip[] }): { hp: number; mp: number } {
  const bonus = bonusOf(m.gear);
  return { hp: m.stats.hp + bonus.hp, mp: m.stats.mp + bonus.mp };
}

function battleStatsOf(m: { stats: Stats; gear: Equip[] }): {
  maxHp: number;
  speed: number;
  armor: number;
  power: number;
} {
  const bonus = bonusOf(m.gear);
  return {
    maxHp: maxVitalsOf(m).hp,
    speed: Math.max(m.stats.speed + bonus.speed, 1),
    armor: bonus.guard,
    power: bonus.power,
  };
}

/** frames の行の数は、lines の中で数えたもの。これまでの知らせの後ろに付ける（#115） */
function settle(play: Play, b: BattleState, lines: string[], frames: Frame[]): Play {
  const pcs = pcsOf(b);
  const members = membersOf(play).map((m, i) => ({ ...m, hp: pcs[i]?.hp ?? m.hp }));
  const next: Play = {
    ...withMembers(play, members),
    notices: [...play.notices, ...lines],
    frames: [...play.frames, ...shiftFrames(frames, play.notices.length)],
  };
  const end = battleEndOf(b);
  return end ? finish(next, end) : { ...next, battle: b };
}

function finish(play: Play, end: BattleEnd): Play {
  const spec = currentBeat(play).battle;
  const { battle: _, ...rest } = play;
  // 終わり方で見つかる特徴は、パーティーの全員が見つける（#201）
  const found = membersOf(play).reduce(
    (seen, _member, by) => findFeatures(seen, spec?.feature?.[end], by).found,
    play.found,
  );
  const lines = [...rest.notices, END_LINE[end]];
  return arrive(
    { ...rest, notices: lines, ...(found ? { found } : {}) },
    { to: spec?.[end], dead: spec?.dead?.[end], wiped: spec?.wiped },
  );
}

function arrive(play: Play, route: Route): Play {
  const members = membersOf(play);
  if (play.scenario.deadly && nextPendingFate(members) !== undefined) {
    return { ...play, trial: { route } };
  }
  const to = routeTo(members, route);
  return to === undefined || to === play.beatId ? play : enter(play, to);
}

/** 運命のカードを待っているところで振ると、そのカードを使う */
export function playFate(play: Play, dice: () => Dice = rollDice): Play {
  const { trial, last: _, ...base } = play;
  const members = membersOf(play);
  const at = nextPendingFate(members);
  const who = at === undefined ? undefined : members[at];
  if (!trial || !who) return play;
  const d = dice();
  const rolled = rollFate(who, d, trial.failed !== undefined);
  const next: Play = {
    ...withMembers(
      base,
      members.map((m, i) => (i === at ? rolled.member : m)),
    ),
    footprints: [...play.footprints, footprintOf(play, FATE, d)],
    notices: rolled.lines,
    frames: [],
  };
  return rolled.end === 'wait'
    ? { ...next, trial: { ...trial, failed: d } }
    : arrive(next, trial.route);
}

export function unfocus(play: Play): Play {
  const { focus: _, ...rest } = play;
  return rest;
}

/** 出てきたカードを出し切ったら、しぼりを外す（#296）。play は、card を出したあとのもの */
function focusAfter(play: Play, card: Card): string | undefined {
  const scene = currentBeat(play).sceneCards;
  const having = havingIds(play.held, birthsOf(play));
  const isLeft = (from: string) =>
    scene.some(
      (c) => c.after === from && !play.tried.includes(c.card.id) && isOpen(c, play.tried, having),
    );
  if (isLeft(card.id)) return card.id;
  const { focus } = play;
  const inFocus = scene.some((c) => c.after === focus && c.card.id === card.id);
  return focus !== undefined && inFocus && isLeft(focus) ? focus : undefined;
}

const DEFAULT_STATS: Stats = { abilities: {}, hp: 3, mp: 0, speed: 6 };

export function startPlay(
  scenario: Scenario,
  character: Character,
  stats: Stats = DEFAULT_STATS,
  gear: Equip[] = [],
  party: Pick<Play, 'cards' | 'followers'> = {},
): Play {
  const play: Play = {
    scenario,
    opened: scenario,
    character,
    beatId: scenario.start,
    footprints: [],
    tried: [],
    held: [],
    stats,
    hp: 0,
    mp: 0,
    gear,
    notices: [],
    frames: [],
    ...party,
  };
  const max = maxVitalsOf(play);
  return enter({ ...play, hp: max.hp, mp: max.mp }, scenario.start);
}

/** アプリ・気づきの作り直し・足跡で、同じ始め方にする */
export const beginPlay = (scenario: Scenario, book: CharacterBook, ch: Character): Play =>
  startPlay(scenario, ch, statsOf(book, ch), startingGear(book, ch));

export function newMember(book: CharacterBook, ch: Character): Member {
  const stats = statsOf(book, ch);
  const gear = startingGear(book, ch);
  const max = maxVitalsOf({ stats, gear });
  return { character: ch, stats, gear, ...max, cards: handOf(book, ch).map((c) => c.id) };
}

/** 2人以上なら、だれのカードかを見分けられるように、全員の手札を覚える */
export function beginParty(scenario: Scenario, book: CharacterBook, party: Character[]): Play {
  const [lead, ...rest] = party;
  if (!lead) throw new Error('パーティーに冒険者がいません');
  if (rest.length === 0) return beginPlay(scenario, book, lead);
  return startPlay(scenario, lead, statsOf(book, lead), startingGear(book, lead), {
    cards: newMember(book, lead).cards ?? [],
    followers: rest.map((ch) => newMember(book, ch)),
  });
}

export const restart = (play: Play, book: CharacterBook): Play =>
  beginParty(
    play.opened,
    book,
    membersOf(play).map((m) => m.character),
  );

export const isHeld = (play: Play, card: Card): boolean =>
  play.held.some((h) => h.card.id === card.id);

export function currentBeat(play: Play): Beat {
  const beat = play.scenario.beats[play.beatId];
  if (!beat) throw new Error(`シーン "${play.beatId}" がありません`);
  return beat;
}

export function respond(
  beat: Beat,
  card: Card,
  held = false,
  tried: string[] = [],
  having: string[] = [],
): Outcome | undefined {
  return responder(beat, card, held, tried, having)?.outcome;
}

export function isOpen(scene: SceneCard, tried: string[], having: string[] = []): boolean {
  if (scene.after !== undefined && !tried.includes(scene.after)) return false;
  const { has = [], lacks = [] } = scene.when ?? {};
  return has.every((id) => having.includes(id)) && !lacks.some((id) => having.includes(id));
}

export const birthsOf = (play: Play): Birth[] =>
  membersOf(play).flatMap((m) => m.stats.birth ?? []);

/** カードが出てくる条件（when）で見るもの */
export const havingIds = (held: Dealt[], births: Birth[]): string[] => [
  ...held.map((h) => h.card.id),
  ...births.map((b) => b.id),
];

/** 応じる順は、ここだけに書く */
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

export const canAnswer = (beat: Beat, card: Card, held = false): boolean =>
  responder(beat, card, held) !== undefined;

const STAY: Outcome = { text: ['それでは、何も変わらなかった。'], from: 'seed' };

interface Judged {
  outcome: Outcome;
  at: Last['at'];
  roll?: Last['roll'];
}

export const BIRTH_BONUS = 1;

function judge(
  outcome: Outcome,
  at: Last['at'],
  { stats }: Member,
  kind: Kind,
  dice: () => Dice,
): Judged {
  if (!outcome.roll) return { outcome, at };
  const d = dice();
  const { target, failure, topic } = outcome.roll;
  const birth = topic && stats.birth?.topics.includes(topic) ? stats.birth.name : undefined;
  const bonus = bonusFor(stats, kind) + (birth ? BIRTH_BONUS : 0);
  const ok = d[0] + d[1] + bonus >= target;
  const roll = { dice: d, bonus, target, ok, ...(birth ? { birth } : {}) };
  return ok
    ? { outcome, at, roll }
    : { outcome: failure, at: at && [...at, 'roll', 'failure'], roll };
}

function respondTo(play: Play, card: Card, actor: Member, dice: () => Dice): Judged {
  const having = havingIds(play.held, birthsOf(play));
  const r = responder(currentBeat(play), card, isHeld(play, card), play.tried, having);
  const at = r && ['beats', play.beatId, ...r.at];
  return judge(r?.outcome ?? STAY, at, actor, card.kind, dice);
}

interface Wounded {
  members: Member[];
  hit: number[];
  fell: boolean;
  route: Route;
}

function wound(play: Play, outcome: Outcome, actor: number, pick: PickOne): Wounded {
  const taken = outcome.hurt ?? 0;
  const before = membersOf(play);
  const hit = hurtTargets(before, outcome, actor, pick);
  const members = before.map((m, i) => (hit.includes(i) ? { ...m, hp: m.hp - taken } : m));
  const limit = play.scenario.limit;
  const fell = limit !== undefined && taken > 0 && members.every((m) => m.hp <= 0);
  return { members, hit, fell, route: fell ? limit : { to: outcome.to } };
}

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

function land(play: Play, next: Play, card: Card, route: Route): Play {
  if (route.to !== undefined && route.to !== play.beatId) return arrive(next, route);
  const stay = { ...next, tried: [...play.tried, card.id] };
  const focus = focusAfter(stay, card);
  return arrive(focus === undefined ? unfocus(stay) : { ...stay, focus }, {});
}

/** 気づきから作り直せるように、判定の出目と、ランダムにダメージを受けた人を残す */
const judgedFootprintOf = (play: Play, card: Card, judged: Judged, w: Wounded): Footprint => ({
  scenario: play.scenario,
  beatId: play.beatId,
  card,
  ...(judged.roll ? { dice: judged.roll.dice } : {}),
  ...(judged.outcome.hurtWho === 'random' && w.hit[0] !== undefined ? { who: w.hit[0] } : {}),
});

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
    footprints: [...play.footprints, judgedFootprintOf(play, card, judged, w)],
    last: lastOf(card, judged, w, actor),
    notices: [],
    frames: [],
    held: exchange(play.held, judged.outcome),
    gear: obtain(play.gear, judged.outcome.equip ?? []),
    ...findFeatures(play.found, judged.outcome.feature, actor),
    ...findKeepsakes(play.keepsakes, judged.outcome.keepsake, actor),
  };
  return land(play, next, card, w.route);
}

/** 読み始めは手の前、手の知らせを読み終えたら手のあと、そのあとは敵と仲間の手番ごと（#115） */
const framesOf = (
  before: BattleState,
  turn: { b: BattleState; lines: string[] },
  after: Frame[],
) => [
  { upto: 0, b: before },
  { upto: turn.lines.length, b: turn.b },
  ...shiftFrames(after, turn.lines.length),
];

function pcTurnOf(play: Play) {
  const b = play.battle;
  const pc = b && turnOf(b);
  const at = pc && memberIndexOf(pc.key);
  const member = at === undefined ? undefined : membersOf(play)[at];
  return b && pc && at !== undefined && member ? { b, pc, at, member } : undefined;
}

function flee(play: Play, b: BattleState, key: string): Play {
  if (!canFlee(play)) return play;
  const { last: _, ...base } = play;
  const away = spendCount(b, key, FLEE_COUNT);
  const fled: Play = {
    ...base,
    footprints: [...play.footprints, footprintOf(play, FLEE)],
    notices: [],
    frames: [{ upto: 0, b: away }],
  };
  return finish({ ...fled, battle: away }, 'flee');
}

export const FLEE: Card = {
  id: 'flee',
  name: '逃げる',
  kind: '身のこなし',
  text: '戦いから逃げ出す。',
};

export const canFlee = (play: Play): boolean =>
  play.battle !== undefined && currentBeat(play).battle?.flee !== undefined;

const footprintOf = (play: Play, card: Card, dice?: Dice, target?: string): Footprint => ({
  scenario: play.scenario,
  beatId: play.beatId,
  card: { id: card.id, name: card.name, kind: card.kind, text: card.text },
  ...(dice ? { dice } : {}),
  ...(target === undefined ? {} : { target }),
});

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
  const turn = pcTurn(b, pc, act, bonusFor(member.stats, act.kind), dice, target);
  const after = advanceToPlayerTurn(turn.b);
  const paid = members.map((m, i) => (i === at ? { ...m, mp: m.mp - (act.mp ?? 0) } : m));
  const next: Play = {
    ...withMembers(base, paid),
    footprints: [...play.footprints, footprintOf(play, act, turn.dice, target)],
    notices: [],
    frames: [],
  };
  return settle(next, after.b, [...turn.lines, ...after.lines], framesOf(b, turn, after.frames));
}

export function playMove(play: Play, by: string, name: string, target?: string): Play {
  const b = play.battle;
  const turn = b && allyTurn(b, `ally:${by}`, name, target);
  if (!turn) return play;
  const after = advanceToPlayerTurn(turn.b);
  const { last: _, ...base } = play;
  const card: Card = { id: name, name, kind: '力わざ', text: '' };
  const step: Footprint = {
    ...footprintOf(play, card, undefined, target),
    by,
  };
  const move = turnOf(b)?.moves.find((m) => m.name === name);
  const next: Play = {
    ...base,
    footprints: [...play.footprints, step],
    notices: [],
    frames: [],
    // 指示した行動で見つかる特徴は、リーダーが見つける（#201）
    ...findFeatures(play.found, move?.feature, 0),
  };
  return settle(next, after.b, [...turn.lines, ...after.lines], framesOf(b, turn, after.frames));
}

const equipLine = (g: Equip, on: boolean): string =>
  on ? `「${g.name}」を装備した` : `「${g.name}」を袋にしまった`;

/** 戦闘の外なら、手番は使わない */
export function playEquip(play: Play, id: string, on: boolean): Play {
  const gear = toggle(play.gear, id, on);
  const g = play.gear.find((x) => x.id === id);
  const b = play.battle;
  // 装備は、いまはリーダーの分だけ付け外しする（#147）。戦闘ではリーダーの手番に
  if (!gear || !g || play.trial || (b && turnOf(b)?.key !== pcKey(0))) return play;
  const { last: _, ...base } = play;
  const card: Card = { id: g.id, name: g.name, kind: '力わざ', text: g.text };
  const step: Footprint = { ...footprintOf(play, card), equip: on ? 'on' : 'off' };
  const worn: Play = {
    ...base,
    gear,
    footprints: [...play.footprints, step],
    notices: [],
    frames: [],
  };
  const max = maxVitalsOf(worn);
  const next = { ...worn, hp: Math.min(play.hp, max.hp), mp: Math.min(play.mp, max.mp) };
  if (!b) return { ...next, notices: [equipLine(g, on)] };
  const fitted = refit(spendCount(b, pcKey(0), EQUIP_COUNT), pcKey(0), battleStatsOf(next));
  const after = advanceToPlayerTurn(fitted);
  const frames = framesOf(b, { b: fitted, lines: [equipLine(g, on)] }, after.frames);
  return settle(next, after.b, [equipLine(g, on), ...after.lines], frames);
}

export function fillText(text: string, book: CharacterBook, ch: Character): string {
  return text
    .replaceAll('{名前}', ch.name)
    .replaceAll('{生まれ}', originOf(book, ch).name)
    .replaceAll('{職業}', jobOf(book, ch).name);
}
