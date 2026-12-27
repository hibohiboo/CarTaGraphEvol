import type { Act } from '../card/types.ts';
import type { Battle, FighterSpec, Move } from '../scenario/types.ts';
import type { Dice } from './dice.ts';

/**
 * 戦闘（#102）。手番は CarTaGraphBoard の DR-0018 のカウント制：
 * ラウンドの初めに、戦う者はみな速さの分のカウントを持つ。カウントのいちばん大きい者が手番を取り、
 * 行動のカウントを払う（残りより多いカウントの行動もしてよい）。全員が0以下になったらラウンドが終わる。
 * 冒険者の攻撃だけ 2d6＋能力値 ≥ 敵の回避で当てる。敵と仲間の攻撃は振らずに当たる。戦う者の位置や距離は無い。
 * 指示する仲間（command、#109）は、手番が来たら遊ぶ人が行動と狙いを選ぶ。
 */

export type Side = 'pc' | 'ally' | 'foe';

/** 戦う者 */
export interface Fighter {
  /** 'pc'（リーダー）・'pc:<パーティーの中の位置>'（#147）・'ally:<仲間の id>'・'foe:<並びの番号>' */
  key: string;
  side: Side;
  name: string;
  hp: number;
  maxHp: number;
  speed: number;
  count: number;
  /** 敵と仲間の行動。冒険者は空（技を選ぶ） */
  moves: Move[];
  /** 使い終えた「1戦闘1回」の行動の名前 */
  used: string[];
  /** 敵の回避 */
  evade?: number;
  /** 遊ぶ人が行動を選ぶ仲間（#109） */
  command?: boolean;
  /** かばっている（#109）。次の自分の手番まで、敵はこの者を狙う */
  guarding?: boolean;
  /** 守り（#111、装備）：受けるダメージを減らす。最低1は受ける */
  guard?: number;
  /** 力（#111、装備）：技のダメージに足す */
  power?: number;
}

export interface BattleState {
  round: number;
  fighters: Fighter[];
}

/** 戦闘の終わり方：勝ち・負け・逃げた */
export type BattleEnd = 'win' | 'lose' | 'flee';

/** 冒険者のことで、戦闘が要るもの */
export interface Hero {
  name: string;
  hp: number;
  maxHp: number;
  speed: number;
  /** 装備の守りと力（#111） */
  guard?: number;
  power?: number;
}

/** 戦う仲間 */
export interface Ally {
  id: string;
  name: string;
  battle: FighterSpec;
  /** 遊ぶ人が行動を選ぶか（#109） */
  command?: boolean;
}

/** 逃げるのに払うカウント（仮） */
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
  used: [],
  ...(evade === undefined ? {} : { evade }),
});

/** パーティーの i 番目の冒険者の key（#147）。リーダーは、1人で遊ぶときと同じ 'pc' */
export const pcKey = (i: number): string => (i === 0 ? 'pc' : `pc:${String(i)}`);

/** 冒険者の key から、パーティーの中の位置を読む。冒険者でなければ undefined */
export function memberAt(key: string): number | undefined {
  if (key === 'pc') return 0;
  const m = /^pc:(\d+)$/.exec(key);
  return m ? Number(m[1]) : undefined;
}

/**
 * 戦闘を始める。始めは1ラウンド目で、みな速さの分のカウントを持つ。
 * heroes はパーティーの冒険者（#147）。先頭がリーダー。倒れている人も並べる（手番は来ない）
 */
export function openBattle(spec: Battle, heroes: Hero[], allies: Ally[]): BattleState {
  const pcs = heroes.map((h, i): Fighter => ({
    ...h,
    key: pcKey(i),
    side: 'pc',
    count: h.speed,
    moves: [],
    used: [],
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

/** パーティーの冒険者（#147）。先頭がリーダー。倒れた人も入る */
export const pcsOf = (b: BattleState): Fighter[] => b.fighters.filter((f) => f.side === 'pc');

export const foesOf = (b: BattleState): Fighter[] =>
  b.fighters.filter((f) => f.side === 'foe' && alive(f));

/** 勝敗がはっきりしたか：敵がみな倒れたら勝ち、冒険者がみな倒れたら負け（#147） */
export function endOf(b: BattleState): BattleEnd | undefined {
  if (foesOf(b).length === 0) return 'win';
  if (!pcsOf(b).some(alive)) return 'lose';
  return undefined;
}

/** a の方が先に手番を取るか：カウントが大きい、同じなら冒険者・仲間・敵の順、同じなら並びの順 */
const before = (a: Fighter, b: Fighter): boolean =>
  a.count !== b.count ? a.count > b.count : ORDER[a.side] < ORDER[b.side];

/** いま手番を取る者。カウントの残っている者がいなければ undefined（ラウンドの終わり） */
export function turnOf(b: BattleState): Fighter | undefined {
  return b.fighters
    .filter((f) => alive(f) && f.count > 0)
    .reduce<Fighter | undefined>((best, f) => (best && !before(f, best) ? best : f), undefined);
}

const update = (b: BattleState, key: string, change: (f: Fighter) => Fighter): BattleState => ({
  ...b,
  fighters: b.fighters.map((f) => (f.key === key ? change(f) : f)),
});

/** カウントを払う */
export const spend = (b: BattleState, key: string, count: number): BattleState =>
  update(b, key, (f) => ({ ...f, count: f.count - count }));

/** 守り（#111）で減らしたダメージ。守りがあっても、最低1は受ける */
const guarded = (f: Fighter | undefined, n: number): number =>
  f?.guard ? Math.max(n - f.guard, 1) : n;

/**
 * ダメージを与える。倒れたら、その知らせも返す。
 * HP はマイナスのまま持つ（深く倒れた人ほど、生死判定が難しく、大きな回復が要る。#209）
 */
function damage(b: BattleState, key: string, raw: number): { b: BattleState; lines: string[] } {
  const n = guarded(
    b.fighters.find((f) => f.key === key),
    raw,
  );
  const next = update(b, key, (f) => ({ ...f, hp: f.hp - n }));
  const t = next.fighters.find((f) => f.key === key);
  const lines = [`${t?.name ?? key}に${String(n)}のダメージ`];
  return { b: next, lines: t && !alive(t) ? [...lines, `${t.name}は倒れた`] : lines };
}

/** 新しいラウンド：生きている者は、みな速さの分のカウントを持つ */
function newRound(b: BattleState): BattleState {
  return {
    round: b.round + 1,
    fighters: b.fighters.map((f) => (alive(f) ? { ...f, count: f.speed } : f)),
  };
}

/** その行動をまだ出せるか：「1戦闘1回」を使い終えていない */
export const canMove = (f: Fighter, m: Move): boolean => !(m.once && f.used.includes(m.name));

/** 敵と仲間が出す行動：上から見て、使い終えていない最初の1つ */
const moveOf = (f: Fighter): Move | undefined => f.moves.find((m) => canMove(f, m));

/**
 * 狙う相手。敵は、かばっている者がいればその者、いなければいちばん HP の多い冒険者側（同じなら冒険者）。
 * 仲間は、いちばん HP の少ない敵
 */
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

/**
 * ボードの一コマ（#115）：知らせの upto 行目までを読んだら、ボードはこの様子になる。
 * 知らせを読み進めるのに合わせてボードを変えるのに使う（ダメージが、文より先にボードへ出ないように）
 */
export interface Frame {
  upto: number;
  b: BattleState;
}

/** 前に n 行の知らせが付くとき、一コマの行の数をずらす */
export const shift = (frames: Frame[], n: number): Frame[] =>
  frames.map((f) => ({ ...f, upto: f.upto + n }));

/**
 * 行動を1つする：カウントを払い、かばう構えを決め直し（#109）、狙った相手にダメージを与える。
 * かばう行動は、相手を狙わなくてよい
 */
function doMove(b: BattleState, f: Fighter, move: Move, target: Fighter | undefined): Turn {
  const paid = update(spend(b, f.key, move.count), f.key, (x) => ({
    ...x,
    used: move.once ? [...x.used, move.name] : x.used,
    guarding: move.guard === true,
  }));
  const lines = [`${f.name}の${move.name}！`];
  if (move.guard) lines.push(`${f.name}は仲間をかばっている`);
  if (!target || move.damage === 0) return { b: paid, lines };
  const hit = damage(paid, target.key, move.damage);
  return { b: hit.b, lines: [...lines, ...hit.lines] };
}

/** 敵か、自分で動く仲間の手番：行動を1つして、カウントを払う */
function npcTurn(b: BattleState, f: Fighter): Turn {
  const move = moveOf(f);
  const target = targetOf(b, f);
  if (!move || (!target && !move.guard)) {
    return { b: spend(b, f.key, f.count), lines: [`${f.name}は様子をうかがっている`] };
  }
  return doMove(b, f, move, target);
}

/** 遊ぶ人が選んで動くか：冒険者と、指示する仲間（#109） */
export const isChosen = (f: Fighter): boolean => f.side === 'pc' || f.command === true;

/**
 * 指示する仲間の手番（#109）：選んだ行動をする。target は狙う敵の key（省いたときは前の敵から）。
 * 手番でない・出せない行動なら undefined
 */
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

/**
 * 装備を付け外ししたあとの冒険者（#111）。HP の最大・守り・力・速さを替える。
 * 速さは、次のラウンドのカウントから効く。HP は新しい最大を超えない。key は冒険者の key（#147）
 */
export const refit = (b: BattleState, key: string, hero: Omit<Hero, 'name' | 'hp'>): BattleState =>
  update(b, key, (p) => ({ ...p, ...hero, hp: Math.min(p.hp, hero.maxHp) }));

/** ラウンドの変わり目の知らせ。足跡でラウンドに分けるのにも使う（#106） */
export const roundLine = (n: number): string => `ラウンド${String(n)}`;

/**
 * 勝敗がつくか、冒険者か指示する仲間（#109）の手番が来るまで、敵と仲間の手番を進める。
 * frames は、ラウンドの変わり目と手番ごとのボードの様子（#115）
 */
export function advance(start: BattleState): { b: BattleState; lines: string[]; frames: Frame[] } {
  let b = start;
  const lines: string[] = [];
  const frames: Frame[] = [];
  for (let guard = 0; guard < 1000 && endOf(b) === undefined; guard++) {
    const t = turnOf(b);
    if (t && isChosen(t)) break;
    if (t === undefined) {
      b = newRound(b);
      lines.push(roundLine(b.round));
      frames.push({ upto: lines.length, b });
      continue;
    }
    const turn = npcTurn(b, t);
    b = turn.b;
    lines.push(...turn.lines);
    frames.push({ upto: lines.length, b });
  }
  return { b, lines, frames };
}

/** その技をいま出せるか：MP が足り、払う HP で倒れない */
export const canUse = (act: Act, mp: number, hp: number): boolean =>
  (act.mp ?? 0) <= mp && (act.hp ?? 0) < hp;

/** 当たったか：sure なら振らずに当たる。振るなら 2d6＋能力値 ≥ 回避 */
function aim(
  act: Act,
  bonus: number,
  d: Dice | undefined,
  evade: number,
): { ok: boolean; text?: string } {
  if (act.sure || d === undefined) return { ok: true };
  const sum = d[0] + d[1] + bonus;
  const ok = sum >= evade;
  const text = `2d6＋${act.kind}：${String(d[0])}＋${String(d[1])}＋${String(bonus)}＝${String(sum)}（回避 ${String(evade)}）……${ok ? '命中' : '外れ'}`;
  return { ok, text };
}

/** 冒険者が技を出した結果 */
export interface PcTurn {
  b: BattleState;
  lines: string[];
  /** 振った出目（sure の技では振らない） */
  dice?: Dice;
}

/** 技で狙う敵：all の技なら敵の全員、ほかは選んだ敵（省いたときは前の敵） */
function targetsOf(b: BattleState, act: Act, target: string | undefined): Fighter[] {
  const foes = foesOf(b);
  const chosen = foes.find((f) => f.key === target) ?? foes[0];
  if (act.all) return foes;
  return chosen ? [chosen] : [];
}

/** 技のカウントと、払う HP を払う */
const pay = (b: BattleState, key: string, act: Act): BattleState =>
  update(spend(b, key, act.count), key, (p) => ({ ...p, hp: p.hp - (act.hp ?? 0) }));

/** 技を出した知らせ。パーティーなら、だれの技かを書く（#147） */
const actLine = (b: BattleState, pc: Fighter, act: Act): string =>
  pcsOf(b).length > 1 ? `${pc.name}の${act.name}！` : `${act.name}！`;

/**
 * 冒険者の手番：技を出す。pc は手番の冒険者（#147）。target は狙う敵の key（all の技と、省いたときは前の敵から）。
 * 振るのは1回で、狙う敵ごとの回避と比べる。払う HP はここで減らし、MP は遊びの状態（Play）で減らす。
 * 力（#111、装備）は技のダメージに足す。パーティーなら、知らせにだれの技かを書く
 */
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
    const roll = aim(act, bonus, d, t.evade ?? 0);
    if (roll.text) lines.push(`${t.name}へ ${roll.text}`);
    if (!roll.ok) continue;
    const hit = damage(next, t.key, act.damage + power);
    next = hit.b;
    lines.push(...hit.lines);
  }
  return { b: next, lines, ...(d ? { dice: d } : {}) };
}
