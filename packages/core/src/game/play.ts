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
  noticed,
  type BattleEnd,
  type BattleState,
  type Frame,
} from './battle.ts';
import { metOf } from './companions.ts';
import { nextPendingFate, rollFate, routeTo, type Route } from './fate/fate.ts';
import { bonusOf, EQUIP_COUNT, startingGear, toggle, type Equip } from './gear.ts';
import { rollDice, type Dice } from './dice.ts';
import {
  actorOf,
  hurtTargets,
  pickAtRandom,
  leaderOf,
  withLeader,
  type Member,
  type PickOne,
} from './members.ts';

import {
  noticesOf,
  type Declaration,
  type Footprint,
  type Last,
  type Result,
} from './footprint/footprint.ts';
import { dealtIn } from '../scenario/dealt.ts';

export type { Dice } from './dice.ts';
export type { Found };

/** いま、シーン・戦闘・生死判定のどこにいるか（#339） */
export type Now =
  | { in: 'scene' }
  | { in: 'battle'; battle: BattleState }
  /** route は、判定が済んだあとの行き先。failed は、運命のカードを待っているときの、外した出目 */
  | { in: 'trial'; route: Route; failed?: Dice };

const SCENE: Now = { in: 'scene' };

export const battleOf = ({ now }: Play): BattleState | undefined =>
  now.in === 'battle' ? now.battle : undefined;

export const trialOf = ({ now }: Play): Extract<Now, { in: 'trial' }> | undefined =>
  now.in === 'trial' ? now : undefined;

export interface Play {
  scenario: Scenario;
  /** 先頭がリーダー */
  party: Member[];
  beatId: string;
  footprints: Footprint[];
  /** 先へ進めなかったカード。同じシーンでは、もう出せない */
  tried: string[];
  held: Dealt[];
  /** 新しい行動カードを出したカードの id。そこから出てきたカードと白紙のカードだけを選ばせる（#54） */
  focus?: string;
  now: Now;
  /** 遊んでいるあいだは知らせず、結末で採るかを選ぶ（#161） */
  found?: Found[];
  keepsakes?: FoundKeepsake[];
  /** いちばん新しい足跡の知らせを、読んだところまでのボード */
  frames: Frame[];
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

const declare = (play: Play, declared: Declaration, ...results: Result[]): Play => ({
  ...play,
  footprints: [
    ...play.footprints,
    { beatId: play.beatId, beat: currentBeat(play), in: play.now.in, declared, results },
  ],
  frames: [],
});

const happen = (play: Play, ...results: Result[]): Play => ({
  ...play,
  footprints: play.footprints.map((f, i, all) =>
    i === all.length - 1 ? { ...f, results: [...f.results, ...results] } : f,
  ),
});

function enter(play: Play, beatId: string): Play {
  const deal = play.scenario.beats[beatId]?.deal ?? [];
  const fresh = deal.filter((d) => !play.held.some((h) => h.card.id === d.card.id));
  const next = { ...unfocus(play), beatId, tried: [], held: [...play.held, ...fresh] };
  const dealt = fresh.map((d) => d.card);
  return startBattleIfAny(happen(next, { type: 'enter', beatId, beat: currentBeat(next), dealt }));
}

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
  const heroes = play.party.map((m) => ({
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
    [{ type: 'battle' }, ...lines],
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

/** frames の行の数は、results の中で数えたもの。これまでの知らせの後ろに付ける（#115） */
function settle(play: Play, b: BattleState, results: Result[], frames: Frame[]): Play {
  const pcs = pcsOf(b);
  const members = play.party.map((m, i) => ({ ...m, hp: pcs[i]?.hp ?? m.hp }));
  const next: Play = {
    ...happen(play, ...results),
    party: members,
    frames: [...play.frames, ...shiftFrames(frames, noticesOf(play).length)],
  };
  const end = battleEndOf(b);
  return end ? finish(next, end) : { ...next, now: { in: 'battle', battle: b } };
}

/** 戦闘で見つけた特徴を、足跡に残す */
function discover(play: Play, found: Found[] | undefined): Play {
  const features = (found ?? []).slice(play.found?.length ?? 0).map((f) => f.feature);
  return found && features.length > 0
    ? { ...happen(play, { type: 'found', features }), found }
    : play;
}

function finish(play: Play, end: BattleEnd): Play {
  const spec = currentBeat(play).battle;
  // 終わり方で見つかる特徴は、パーティーの全員が見つける（#201）
  const found = play.party.reduce(
    (seen, _member, by) => findFeatures(seen, spec?.feature?.[end], by).found,
    play.found,
  );
  return arrive(discover({ ...happen(play, { type: 'end', end }), now: SCENE }, found), {
    to: spec?.[end],
    dead: spec?.dead?.[end],
    wiped: spec?.wiped,
  });
}

function arrive(play: Play, route: Route): Play {
  const members = play.party;
  if (play.scenario.deadly && nextPendingFate(members) !== undefined) {
    return { ...play, now: { in: 'trial', route } };
  }
  const to = routeTo(members, route);
  return to === undefined || to === play.beatId ? play : enter(play, to);
}

/** 運命のカードを待っているところで振ると、そのカードを使う */
export function playFate(play: Play, dice: () => Dice = rollDice): Play {
  const trial = trialOf(play);
  const members = play.party;
  const at = nextPendingFate(members);
  const who = at === undefined ? undefined : members[at];
  if (!trial || !who) return play;
  const d = dice();
  const rolled = rollFate(who, d, trial.failed !== undefined);
  const next: Play = {
    ...declare(
      play,
      { do: 'fate', dice: d },
      ...rolled.lines.map((text): Result => ({ type: 'fate', text })),
    ),
    party: members.map((m, i) => (i === at ? rolled.member : m)),
  };
  return rolled.end === 'wait'
    ? { ...next, now: { ...trial, failed: d } }
    : arrive({ ...next, now: SCENE }, trial.route);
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

export function startPlay(scenario: Scenario, party: Member[]): Play {
  const beat = scenario.beats[scenario.start];
  if (!beat) throw new Error(`シーン "${scenario.start}" がありません`);
  const play: Play = {
    scenario,
    party,
    beatId: scenario.start,
    now: SCENE,
    footprints: [{ beatId: scenario.start, beat, in: 'scene', results: [] }],
    tried: [],
    held: [],
    frames: [],
  };
  return enter(play, scenario.start);
}

export function newMember(book: CharacterBook, ch: Character): Member {
  const stats = statsOf(book, ch);
  const gear = startingGear(book, ch);
  const max = maxVitalsOf({ stats, gear });
  return { character: ch, stats, gear, ...max, cards: handOf(book, ch).map((c) => c.id) };
}

/** アプリと、気づきの作り直しで、同じ始め方にする */
export function beginParty(scenario: Scenario, book: CharacterBook, party: Character[]): Play {
  if (party.length === 0) throw new Error('パーティーに冒険者がいません');
  return startPlay(
    scenario,
    party.map((ch) => newMember(book, ch)),
  );
}

export const beginPlay = (scenario: Scenario, book: CharacterBook, ch: Character): Play =>
  beginParty(scenario, book, [ch]);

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

export const birthsOf = (play: Play): Birth[] => play.party.flatMap((m) => m.stats.birth ?? []);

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
  const before = play.party;
  const hit = hurtTargets(before, outcome, actor, pick);
  const members = before.map((m, i) => (hit.includes(i) ? { ...m, hp: m.hp - taken } : m));
  const limit = play.scenario.limit;
  const fell = limit !== undefined && taken > 0 && members.every((m) => m.hp <= 0);
  return { members, hit, fell, route: fell ? limit : { to: outcome.to } };
}

/** 失ったあとなので、持っているカードからは引けない */
const lostNames = (scenario: Scenario, ids: string[]): string[] =>
  ids.map((id) => dealtIn(scenario).find((d) => d.card.id === id)?.card.name ?? id);

function resultOf(play: Play, card: Card, judged: Judged, w: Wounded, actor: number): Result {
  const { outcome, at, roll } = judged;
  const party = w.members.length > 1;
  const name = (i: number) => w.members[i]?.character.name ?? '';
  const last: Last = {
    card,
    outcome,
    ...(at ? { at } : {}),
    ...(roll ? { roll } : {}),
    ...(outcome.lose ? { lost: lostNames(play.scenario, outcome.lose) } : {}),
    ...(w.fell ? { fell: true } : {}),
    ...(party ? { by: name(actor) } : {}),
    ...(party && w.hit.length > 0 ? { hurtWho: w.hit.map(name) } : {}),
  };
  return { type: 'card', last };
}

function land(play: Play, next: Play, card: Card, route: Route): Play {
  if (route.to !== undefined && route.to !== play.beatId) return arrive(next, route);
  const stay = { ...next, tried: [...play.tried, card.id] };
  const focus = focusAfter(stay, card);
  return arrive(focus === undefined ? unfocus(stay) : { ...stay, focus }, {});
}

/** 判定の出目と、ランダムにダメージを受けた人を残す */
const declaredCard = (card: Card, { outcome, roll }: Judged, { hit }: Wounded): Declaration => ({
  do: 'card',
  id: card.id,
  ...(roll ? { dice: roll.dice } : {}),
  ...(outcome.hurtWho === 'random' && hit[0] !== undefined ? { who: hit[0] } : {}),
});

export function playCard(
  play: Play,
  card: Card,
  dice: () => Dice = rollDice,
  pick: PickOne = pickAtRandom,
): Play {
  if (play.now.in !== 'scene') return play;
  const members = play.party;
  const actor = actorOf(members, card);
  const who = actor === undefined ? undefined : members[actor];
  if (actor === undefined || !who) return play;
  const judged = respondTo(play, card, who, dice);
  const w = wound(play, judged.outcome, actor, pick);
  const next: Play = {
    ...declare(play, declaredCard(card, judged, w), resultOf(play, card, judged, w, actor)),
    party: withLeader(w.members, ({ gear }) => ({
      gear: obtain(gear, judged.outcome.equip ?? []),
    })),
    held: exchange(play.held, judged.outcome),
    ...findFeatures(play.found, judged.outcome.feature, actor),
    ...findKeepsakes(play.keepsakes, judged.outcome.keepsake, actor),
  };
  return land(play, next, card, w.route);
}

/** 読み始めは行動の前、行動の知らせを読み終えたら行動のあと、そのあとは敵と仲間の手番ごと（#115） */
const framesOf = (
  before: BattleState,
  turn: { b: BattleState; lines: unknown[] },
  after: Frame[],
) => [
  { upto: 0, b: before },
  { upto: turn.lines.length, b: turn.b },
  ...shiftFrames(after, turn.lines.length),
];

function pcTurnOf(play: Play) {
  const b = battleOf(play);
  const pc = b && turnOf(b);
  const at = pc && memberIndexOf(pc.key);
  const member = at === undefined ? undefined : play.party[at];
  return b && pc && at !== undefined && member ? { b, pc, at, member } : undefined;
}

function flee(play: Play, b: BattleState, key: string): Play {
  if (!canFlee(play)) return play;
  const away = spendCount(b, key, FLEE_COUNT);
  return finish({ ...declare(play, { do: 'flee' }), frames: [{ upto: 0, b: away }] }, 'flee');
}

export const FLEE: Card = {
  id: 'flee',
  name: '逃げる',
  kind: '身のこなし',
  text: '戦いから逃げ出す。',
};

export const canFlee = (play: Play): boolean =>
  play.now.in === 'battle' && currentBeat(play).battle?.flee !== undefined;

export function playAct(
  play: Play,
  act: Act | 'flee',
  target?: string,
  dice: () => Dice = rollDice,
): Play {
  const t = pcTurnOf(play);
  if (!t) return play;
  const { b, pc, at, member } = t;
  if (act === 'flee') return flee(play, b, pc.key);
  if (!canUse(act, member.mp, pc.hp)) return play;
  const turn = pcTurn(b, pc, act, bonusFor(member.stats, act.kind), dice, target);
  const after = advanceToPlayerTurn(turn.b);
  const next: Play = {
    ...declare(play, {
      do: 'act',
      id: act.id,
      ...(turn.dice ? { dice: turn.dice } : {}),
      ...(target === undefined ? {} : { target }),
    }),
    party: play.party.map((m, i) => (i === at ? { ...m, mp: m.mp - (act.mp ?? 0) } : m)),
  };
  return settle(
    next,
    after.b,
    [...noticed(turn.lines), ...after.lines],
    framesOf(b, turn, after.frames),
  );
}

export function playMove(play: Play, by: string, name: string, target?: string): Play {
  const b = battleOf(play);
  const turn = b && allyTurn(b, `ally:${by}`, name, target);
  if (!turn) return play;
  const after = advanceToPlayerTurn(turn.b);
  const move = turnOf(b)?.moves.find((m) => m.name === name);
  const declared: Declaration = {
    do: 'move',
    by,
    name,
    ...(target === undefined ? {} : { target }),
  };
  // 指示した行動で見つかる特徴は、リーダーが見つける（#201）
  const next = discover(declare(play, declared), findFeatures(play.found, move?.feature, 0).found);
  return settle(
    next,
    after.b,
    [...noticed(turn.lines), ...after.lines],
    framesOf(b, turn, after.frames),
  );
}

/** 戦闘の外なら、手番は使わない */
export function playEquip(play: Play, id: string, on: boolean): Play {
  const lead = leaderOf(play.party);
  const gear = toggle(lead.gear, id, on);
  const g = lead.gear.find((x) => x.id === id);
  const b = battleOf(play);
  // 装備は、いまはリーダーの分だけ付け外しする（#147）。戦闘ではリーダーの手番に
  if (!gear || !g || play.now.in === 'trial' || (b && turnOf(b)?.key !== pcKey(0))) return play;
  const result: Result = {
    type: 'equip',
    gear: { id: g.id, name: g.name, text: g.text },
    on,
  };
  const max = maxVitalsOf({ ...lead, gear });
  const worn = { gear, hp: Math.min(lead.hp, max.hp), mp: Math.min(lead.mp, max.mp) };
  const next: Play = {
    ...declare(play, { do: 'equip', id, on }),
    party: withLeader(play.party, () => worn),
  };
  if (!b) return happen(next, result);
  const fitted = refit(
    spendCount(b, pcKey(0), EQUIP_COUNT),
    pcKey(0),
    battleStatsOf(leaderOf(next.party)),
  );
  const after = advanceToPlayerTurn(fitted);
  const frames = framesOf(b, { b: fitted, lines: [result] }, after.frames);
  return settle(next, after.b, [result, ...after.lines], frames);
}

export function fillText(text: string, book: CharacterBook, ch: Character): string {
  return text
    .replaceAll('{名前}', ch.name)
    .replaceAll('{生まれ}', originOf(book, ch).name)
    .replaceAll('{職業}', jobOf(book, ch).name);
}
