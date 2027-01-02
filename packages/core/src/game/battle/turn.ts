import {
  type Fighter,
  type BattleState,
  update,
  alive,
  canMove,
  nextMoveOf,
  ORDER,
  foesOf,
  spendCount,
  turnOf,
  type Frame,
  battleEndOf,
  isPlayerControlled,
  pcsOf,
} from './battle.ts';
import type { Move } from '../../scenario/types.ts';
import type { Act } from '../../card/types.ts';
import type { Dice } from '../dice.ts';
import { damage, freshened, hinder, support, type Turn } from './effects.ts';
import { abilityOf } from '../../card/character.ts';
import { signed } from '../../signed.ts';

/** 仮の値 */
export const FLEE_COUNT = 4;

function newRound(b: BattleState): BattleState {
  return {
    ...b,
    round: b.round + 1,
    fighters: b.fighters.map((f) => (alive(f) ? freshened(f) : f)),
  };
}

const pick = (list: Fighter[], better: (a: Fighter, c: Fighter) => boolean) =>
  list.reduce<Fighter | undefined>((best, c) => (best && !better(c, best) ? best : c), undefined);

const isHardier = (a: Fighter, c: Fighter): boolean =>
  a.hp > c.hp || (a.hp === c.hp && ORDER[a.side] < ORDER[c.side]);

function preyOf(f: Fighter, side: Fighter[]): Fighter | undefined {
  if (f.aim === 'weak') return pick(side, (a, c) => a.hp < c.hp);
  const last = f.aim === 'last' ? side.find((x) => x.key === f.foughtBy) : undefined;
  return last ?? pick(side, isHardier);
}

function targetOf(b: BattleState, f: Fighter): Fighter | undefined {
  if (f.side === 'foe') {
    const side = b.fighters.filter((x) => x.side !== 'foe' && alive(x));
    return side.find((x) => x.guarding) ?? preyOf(f, side);
  }
  return pick(foesOf(b), (a, c) => a.hp < c.hp);
}

function doMove(b: BattleState, f: Fighter, move: Move, target: Fighter | undefined): Turn {
  const paid = update(spendCount(b, f.key, move.count), f.key, (x) => ({
    ...x,
    done: (x.done ?? 0) + 1,
    usedMoves: move.once ? [...x.usedMoves, move.name] : x.usedMoves,
    guarding: move.guard === true,
  }));
  const lines = [`${f.name}の${move.name}！`];
  if (move.guard) lines.push(`${f.name}は仲間をかばっている`);
  if (!target || move.damage === 0) return { b: paid, lines };
  if (f.blinded) {
    const seen = update(paid, f.key, (x) => ({ ...x, blinded: false }));
    return { b: seen, lines: [...lines, `${f.name}の攻撃は、外れた`] };
  }
  const fought = update(paid, target.key, (x) => ({ ...x, foughtBy: f.key }));
  const hit = damage(fought, target.key, move.damage);
  return { b: hit.b, lines: [...lines, ...hit.lines] };
}

/** 次に大技が来る敵は、先に知らせる */
function foretell(t: Turn, key: string): Turn {
  const next = t.b.fighters.find((f) => f.key === key);
  const sign = next && nextMoveOf(next)?.sign;
  return sign && battleEndOf(t.b) === undefined ? { ...t, lines: [...t.lines, sign] } : t;
}

function npcTurn(b: BattleState, f: Fighter): Turn {
  const move = nextMoveOf(f);
  const target = targetOf(b, f);
  if (!move || (!target && !move.guard)) {
    return { b: spendCount(b, f.key, f.count), lines: [`${f.name}は様子をうかがっている`] };
  }
  return foretell(doMove(b, f, move, target), f.key);
}

export function allyTurn(
  b: BattleState,
  key: string,
  name: string,
  target?: string,
): Turn | undefined {
  const f = turnOf(b);
  const move = f?.moves.find((m) => m.name === name);
  if (f?.key !== key || !f.command || !move || !canMove(f, move)) return undefined;
  const foes = foesOf(b);
  return doMove(b, f, move, foes.find((x) => x.key === target) ?? foes[0]);
}

/** roll は、判定の式。窓では読ませず、過去ログにだけ残す（#462） */
export interface Told {
  text: string;
  roll?: string;
}

export type BattleLine = ({ type: 'notice' } & Told) | { type: 'round'; round: number };

export const noticed = (lines: (string | Told)[]): BattleLine[] =>
  lines.map((x) => ({ type: 'notice', ...(typeof x === 'string' ? { text: x } : x) }));

export function advanceToPlayerTurn(start: BattleState): {
  b: BattleState;
  lines: BattleLine[];
  frames: Frame[];
} {
  let b = start;
  const lines: BattleLine[] = [];
  const frames: Frame[] = [];
  for (let guard = 0; guard < 1000 && battleEndOf(b) === undefined; guard++) {
    const t = turnOf(b);
    if (t && isPlayerControlled(t)) break;
    if (t === undefined) {
      b = newRound(b);
      lines.push({ type: 'round', round: b.round });
      frames.push({ upto: lines.length, b });
      continue;
    }
    const turn = npcTurn(b, t);
    b = turn.b;
    lines.push(...noticed(turn.lines));
    frames.push({ upto: lines.length, b });
  }
  return { b, lines, frames };
}

export const canUse = (act: Act, mp: number, hp: number): boolean =>
  (act.mp ?? 0) <= mp && (act.hp ?? 0) < hp;

function rollHit(
  act: Act,
  bonus: number,
  d: Dice | undefined,
  evade: number,
): { ok: boolean; text?: string } {
  if (act.sure || d === undefined) return { ok: true };
  const sum = d[0] + d[1] + bonus;
  const ok = sum >= evade;
  const text = `2d6＋${abilityOf(act.kind)}：${String(d[0])}＋${String(d[1])}${signed(bonus)}＝${String(sum)}（回避 ${String(evade)}）……${ok ? '命中' : '外れ'}`;
  return { ok, text };
}

export interface PcTurn {
  b: BattleState;
  lines: (string | Told)[];
  dice?: Dice;
}

function targetsOf(b: BattleState, act: Act, target: string | undefined): Fighter[] {
  const foes = foesOf(b);
  const chosen = foes.find((f) => f.key === target) ?? foes[0];
  if (act.all) return foes;
  return chosen ? [chosen] : [];
}

/** 構え（引きつけ）は、次の自分の手番まで */
const pay = (b: BattleState, key: string, act: Act): BattleState =>
  update(spendCount(b, key, act.count), key, (p) => ({
    ...p,
    usedMoves: act.once ? [...p.usedMoves, act.id] : p.usedMoves,
    ...(act.perRound ? { usedNow: [...(p.usedNow ?? []), act.id] } : {}),
    ward: 0,
    dodging: false,
    hp: p.hp - (act.hp ?? 0),
    guarding: false,
  }));

function actLine(b: BattleState, pc: Fighter, act: Act): string {
  if (act.says) return `${pc.name}は、${act.says}！`;
  return pcsOf(b).length > 1 ? `${pc.name}の${act.name}！` : `${act.name}！`;
}

const aimOf = (b: BattleState, act: Act, bonus: number): number =>
  bonus + (act.hit ?? 0) + (b.light ?? 0);

/** 必ず当たる技では、合図を使わずに残す */
const isCued = (b: BattleState, pc: Fighter, act: Act): boolean =>
  !act.sure && b.cue !== undefined && b.cue !== pc.key;

const rawOf = (b: BattleState, pc: Fighter, act: Act): number =>
  act.damage + (pc.power ?? 0) + (b.edge ?? 0);

const withoutCue = ({ cue: _cue, ...b }: BattleState): BattleState => b;

function strike(b: BattleState, t: Fighter, act: Act, raw: number): Turn {
  const hit = damage(b, t.key, raw, act.pierce);
  const slowed = hinder(hit.b, t.key, act);
  return { b: slowed.b, lines: [...hit.lines, ...slowed.lines] };
}

const withRoll = ([text = '', ...rest]: string[], roll: string | undefined): PcTurn['lines'] =>
  roll ? [{ text, roll }, ...rest] : [text, ...rest];

/** MP はここでは減らさず、遊びの状態（Play）で減らす */
export function pcTurn(
  b: BattleState,
  pc: Fighter,
  act: Act,
  bonus: number,
  dice: () => Dice,
  target?: string,
): PcTurn {
  const targets = targetsOf(b, act, target);
  if (act.damage === 0) {
    const helped = support(pay(b, pc.key, act), pc.key, act, targets);
    return { b: helped.b, lines: [actLine(b, pc, act), ...helped.lines] };
  }
  const cued = isCued(b, pc, act);
  const d = act.sure || cued ? undefined : dice();
  const raw = rawOf(b, pc, act);
  let next = pay(cued ? withoutCue(b) : b, pc.key, act);
  const lines: PcTurn['lines'] = [actLine(b, pc, act)];
  for (const t of targets) {
    next = update(next, t.key, (f) => ({ ...f, foughtBy: pc.key }));
    const roll = rollHit(act, aimOf(b, act, bonus), d, t.evade ?? 0);
    const struck = roll.ok
      ? strike(next, t, act, raw)
      : { b: next, lines: [`${t.name}は、かわした`] };
    next = struck.b;
    lines.push(...withRoll(struck.lines, roll.text && `${t.name}へ ${roll.text}`));
  }
  return { b: next, lines, ...(d ? { dice: d } : {}) };
}
