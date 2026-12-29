import { signed } from '../signed.ts';
import { abilityOf } from '../card/character.ts';
import type { Act } from '../card/types.ts';
import type { Battle, FighterSpec, Move } from '../scenario/types.ts';
import type { Dice } from './dice.ts';

/** カウント制の決まりと理由は docs/decisions/0032 */

export type Side = 'pc' | 'ally' | 'foe';

export interface Fighter {
  /** 'pc'（リーダー）・'pc:<パーティーの中の位置>'（#147）・'ally:<仲間の id>'・'foe:<並びの番号>' */
  key: string;
  side: Side;
  name: string;
  hp: number;
  maxHp: number;
  speed: number;
  count: number;
  moves: Move[];
  usedMoves: string[];
  evade?: number;
  command?: boolean;
  /** 次の自分の手番まで、敵はこの者を狙う */
  guarding?: boolean;
  armor?: number;
  power?: number;
}

export interface BattleState {
  round: number;
  fighters: Fighter[];
}

export type BattleEnd = 'win' | 'lose' | 'flee';

export interface Hero {
  name: string;
  hp: number;
  maxHp: number;
  speed: number;
  armor?: number;
  power?: number;
}

export interface Ally {
  id: string;
  name: string;
  battle: FighterSpec;
  command?: boolean;
}

/** 仮の値 */
export const FLEE_COUNT = 4;

const ORDER: Record<Side, number> = { pc: 0, ally: 1, foe: 2 };

const fighter = (
  key: string,
  side: Side,
  name: string,
  spec: FighterSpec,
  evade?: number,
): Fighter => ({
  key,
  side,
  name,
  hp: spec.hp,
  maxHp: spec.hp,
  speed: spec.speed,
  count: spec.speed,
  moves: spec.moves,
  usedMoves: [],
  ...(evade === undefined ? {} : { evade }),
});

/** リーダーは、1人で遊ぶときと同じ key にする */
export const pcKey = (i: number): string => (i === 0 ? 'pc' : `pc:${String(i)}`);

export function memberIndexOf(key: string): number | undefined {
  if (key === 'pc') return 0;
  const m = /^pc:(\d+)$/.exec(key);
  return m ? Number(m[1]) : undefined;
}

/** 倒れている人も並べる（手番は来ない） */
export function openBattle(spec: Battle, heroes: Hero[], allies: Ally[]): BattleState {
  const pcs = heroes.map((h, i): Fighter => ({
    ...h,
    key: pcKey(i),
    side: 'pc',
    count: h.speed,
    moves: [],
    usedMoves: [],
  }));
  return {
    round: 1,
    fighters: [
      ...pcs,
      ...allies.map((a) => ({
        ...fighter(`ally:${a.id}`, 'ally', a.name, a.battle),
        ...(a.command ? { command: true } : {}),
      })),
      ...spec.foes.map((f, i) => fighter(`foe:${String(i)}`, 'foe', f.name, f, f.evade)),
    ],
  };
}

const alive = (f: Fighter): boolean => f.hp > 0;

export const pcOf = (b: BattleState): Fighter => {
  const pc = b.fighters.find((f) => f.side === 'pc');
  if (!pc) throw new Error('戦闘に冒険者がいません');
  return pc;
};

export const pcsOf = (b: BattleState): Fighter[] => b.fighters.filter((f) => f.side === 'pc');

export const foesOf = (b: BattleState): Fighter[] =>
  b.fighters.filter((f) => f.side === 'foe' && alive(f));

export function battleEndOf(b: BattleState): BattleEnd | undefined {
  if (foesOf(b).length === 0) return 'win';
  if (!pcsOf(b).some(alive)) return 'lose';
  return undefined;
}

const actsBefore = (a: Fighter, b: Fighter): boolean =>
  a.count !== b.count ? a.count > b.count : ORDER[a.side] < ORDER[b.side];

export function turnOf(b: BattleState): Fighter | undefined {
  return b.fighters
    .filter((f) => alive(f) && f.count > 0)
    .reduce<Fighter | undefined>((best, f) => (best && !actsBefore(f, best) ? best : f), undefined);
}

const update = (b: BattleState, key: string, change: (f: Fighter) => Fighter): BattleState => ({
  ...b,
  fighters: b.fighters.map((f) => (f.key === key ? change(f) : f)),
});

export const spendCount = (b: BattleState, key: string, count: number): BattleState =>
  update(b, key, (f) => ({ ...f, count: f.count - count }));

const damageAfterGuard = (f: Fighter | undefined, n: number): number =>
  f?.armor ? Math.max(n - f.armor, 1) : n;

/** HP はマイナスのまま持つ。深く倒れた人ほど、生死判定が難しく、大きな回復が要る（#209） */
function damage(b: BattleState, key: string, raw: number): { b: BattleState; lines: string[] } {
  const n = damageAfterGuard(
    b.fighters.find((f) => f.key === key),
    raw,
  );
  const next = update(b, key, (f) => ({ ...f, hp: f.hp - n }));
  const t = next.fighters.find((f) => f.key === key);
  const lines = [`${t?.name ?? key}に${String(n)}のダメージ`];
  return { b: next, lines: t && !alive(t) ? [...lines, `${t.name}は倒れた`] : lines };
}

function newRound(b: BattleState): BattleState {
  return {
    round: b.round + 1,
    fighters: b.fighters.map((f) => (alive(f) ? { ...f, count: f.speed } : f)),
  };
}

export const canMove = (f: Fighter, m: Move): boolean => !(m.once && f.usedMoves.includes(m.name));

const nextMoveOf = (f: Fighter): Move | undefined => f.moves.find((m) => canMove(f, m));

function targetOf(b: BattleState, f: Fighter): Fighter | undefined {
  const pick = (list: Fighter[], better: (a: Fighter, c: Fighter) => boolean) =>
    list.reduce<Fighter | undefined>((best, c) => (best && !better(c, best) ? best : c), undefined);
  if (f.side === 'foe') {
    const side = b.fighters.filter((x) => x.side !== 'foe' && alive(x));
    const guard = side.find((x) => x.guarding);
    if (guard) return guard;
    return pick(side, (a, c) => a.hp > c.hp || (a.hp === c.hp && ORDER[a.side] < ORDER[c.side]));
  }
  return pick(foesOf(b), (a, c) => a.hp < c.hp);
}

type Turn = { b: BattleState; lines: string[] };

/** upto は、知らせの何行目までを読んだか。ダメージが、文より先にボードへ出ないようにする（#115） */
export interface Frame {
  upto: number;
  b: BattleState;
}

export const shiftFrames = (frames: Frame[], n: number): Frame[] =>
  frames.map((f) => ({ ...f, upto: f.upto + n }));

function doMove(b: BattleState, f: Fighter, move: Move, target: Fighter | undefined): Turn {
  const paid = update(spendCount(b, f.key, move.count), f.key, (x) => ({
    ...x,
    usedMoves: move.once ? [...x.usedMoves, move.name] : x.usedMoves,
    guarding: move.guard === true,
  }));
  const lines = [`${f.name}の${move.name}！`];
  if (move.guard) lines.push(`${f.name}は仲間をかばっている`);
  if (!target || move.damage === 0) return { b: paid, lines };
  const hit = damage(paid, target.key, move.damage);
  return { b: hit.b, lines: [...lines, ...hit.lines] };
}

function npcTurn(b: BattleState, f: Fighter): Turn {
  const move = nextMoveOf(f);
  const target = targetOf(b, f);
  if (!move || (!target && !move.guard)) {
    return { b: spendCount(b, f.key, f.count), lines: [`${f.name}は様子をうかがっている`] };
  }
  return doMove(b, f, move, target);
}

export const isPlayerControlled = (f: Fighter): boolean => f.side === 'pc' || f.command === true;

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

/** 速さは、次のラウンドのカウントから効く */
export const refit = (b: BattleState, key: string, hero: Omit<Hero, 'name' | 'hp'>): BattleState =>
  update(b, key, (p) => ({ ...p, ...hero, hp: Math.min(p.hp, hero.maxHp) }));

export type BattleLine = { type: 'notice'; text: string } | { type: 'round'; round: number };

export const noticed = (lines: string[]): BattleLine[] =>
  lines.map((text) => ({ type: 'notice', text }));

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
  lines: string[];
  dice?: Dice;
}

function targetsOf(b: BattleState, act: Act, target: string | undefined): Fighter[] {
  const foes = foesOf(b);
  const chosen = foes.find((f) => f.key === target) ?? foes[0];
  if (act.all) return foes;
  return chosen ? [chosen] : [];
}

const pay = (b: BattleState, key: string, act: Act): BattleState =>
  update(spendCount(b, key, act.count), key, (p) => ({ ...p, hp: p.hp - (act.hp ?? 0) }));

const actLine = (b: BattleState, pc: Fighter, act: Act): string =>
  pcsOf(b).length > 1 ? `${pc.name}の${act.name}！` : `${act.name}！`;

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
  const d = act.sure ? undefined : dice();
  const power = pc.power ?? 0;
  let next = pay(b, pc.key, act);
  const lines = [actLine(b, pc, act)];
  for (const t of targets) {
    const roll = rollHit(act, bonus, d, t.evade ?? 0);
    if (roll.text) lines.push(`${t.name}へ ${roll.text}`);
    if (!roll.ok) continue;
    const hit = damage(next, t.key, act.damage + power);
    next = hit.b;
    lines.push(...hit.lines);
  }
  return { b: next, lines, ...(d ? { dice: d } : {}) };
}
