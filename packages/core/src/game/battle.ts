import type { Act } from '../card/types.ts';
import type { Battle, FighterSpec, Move } from '../scenario/types.ts';
import type { Dice } from './dice.ts';

/**
 * 戦闘（#102）。手番は CarTaGraphBoard の DR-0018 のカウント制：
 * ラウンドの初めに、戦う者はみな速さの分のカウントを持つ。カウントのいちばん大きい者が手番を取り、
 * 行動のカウントを払う（残りより多いカウントの行動もしてよい）。全員が0以下になったらラウンドが終わる。
 * 冒険者の攻撃だけ 2d6＋能力値 ≥ 敵の回避で当てる。敵と仲間の攻撃は振らずに当たる。盤面（マス目）は無い。
 */

export type Side = 'pc' | 'ally' | 'foe';

/** 戦う者 */
export interface Fighter {
  /** 'pc'・'ally:<仲間の id>'・'foe:<並びの番号>' */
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
}

/** 戦う仲間 */
export interface Ally {
  id: string;
  name: string;
  battle: FighterSpec;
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

/** 戦闘を始める。始めは1ラウンド目で、みな速さの分のカウントを持つ */
export function openBattle(spec: Battle, hero: Hero, allies: Ally[]): BattleState {
  const pc: Fighter = { ...hero, key: 'pc', side: 'pc', count: hero.speed, moves: [], used: [] };
  return {
    round: 1,
    fighters: [
      pc,
      ...allies.map((a) => fighter(`ally:${a.id}`, 'ally', a.name, a.battle)),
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

export const foesOf = (b: BattleState): Fighter[] =>
  b.fighters.filter((f) => f.side === 'foe' && alive(f));

/** 勝敗がはっきりしたか：敵がみな倒れたら勝ち、冒険者が倒れたら負け */
export function endOf(b: BattleState): BattleEnd | undefined {
  if (foesOf(b).length === 0) return 'win';
  if (!alive(pcOf(b))) return 'lose';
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

/** ダメージを与える。倒れたら、その知らせも返す */
function damage(b: BattleState, key: string, n: number): { b: BattleState; lines: string[] } {
  const next = update(b, key, (f) => ({ ...f, hp: Math.max(f.hp - n, 0) }));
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

/** 敵と仲間が出す行動：上から見て、使い終えていない最初の1つ */
const moveOf = (f: Fighter): Move | undefined =>
  f.moves.find((m) => !(m.once && f.used.includes(m.name)));

/** 狙う相手。敵は、いちばん HP の多い冒険者側（同じなら冒険者）。仲間は、いちばん HP の少ない敵 */
function targetOf(b: BattleState, f: Fighter): Fighter | undefined {
  const pick = (list: Fighter[], better: (a: Fighter, c: Fighter) => boolean) =>
    list.reduce<Fighter | undefined>((best, c) => (best && !better(c, best) ? best : c), undefined);
  if (f.side === 'foe') {
    const side = b.fighters.filter((x) => x.side !== 'foe' && alive(x));
    return pick(side, (a, c) => a.hp > c.hp || (a.hp === c.hp && ORDER[a.side] < ORDER[c.side]));
  }
  return pick(foesOf(b), (a, c) => a.hp < c.hp);
}

/** 敵か仲間の手番：行動を1つして、カウントを払う */
function npcTurn(b: BattleState, f: Fighter): { b: BattleState; lines: string[] } {
  const move = moveOf(f);
  const target = targetOf(b, f);
  if (!move || !target) {
    return { b: spend(b, f.key, f.count), lines: [`${f.name}は様子をうかがっている`] };
  }
  const paid = update(spend(b, f.key, move.count), f.key, (x) =>
    move.once ? { ...x, used: [...x.used, move.name] } : x,
  );
  const hit = damage(paid, target.key, move.damage);
  return { b: hit.b, lines: [`${f.name}の${move.name}！`, ...hit.lines] };
}

/** ラウンドの変わり目の知らせ。足跡でラウンドに分けるのにも使う（#106） */
export const roundLine = (n: number): string => `ラウンド${String(n)}`;

/** 勝敗がつくか、冒険者の手番が来るまで、敵と仲間の手番を進める */
export function advance(start: BattleState): { b: BattleState; lines: string[] } {
  let b = start;
  const lines: string[] = [];
  for (let guard = 0; guard < 1000 && endOf(b) === undefined; guard++) {
    const t = turnOf(b);
    if (t?.side === 'pc') break;
    if (t === undefined) {
      b = newRound(b);
      lines.push(roundLine(b.round));
      continue;
    }
    const turn = npcTurn(b, t);
    b = turn.b;
    lines.push(...turn.lines);
  }
  return { b, lines };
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

/**
 * 冒険者の手番：技を出す。target は狙う敵の key（all の技と、省いたときは前の敵から）。
 * 振るのは1回で、狙う敵ごとの回避と比べる。払う HP はここで減らし、MP は遊びの状態（Play）で減らす
 */
export function pcTurn(
  b: BattleState,
  act: Act,
  bonus: number,
  dice: () => Dice,
  target?: string,
): PcTurn {
  const foes = foesOf(b);
  const chosen = foes.find((f) => f.key === target) ?? foes[0];
  const targets = act.all ? foes : chosen ? [chosen] : [];
  const d = act.sure ? undefined : dice();
  let next = update(spend(b, 'pc', act.count), 'pc', (p) => ({ ...p, hp: p.hp - (act.hp ?? 0) }));
  const lines = [`${act.name}！`];
  for (const t of targets) {
    const roll = aim(act, bonus, d, t.evade ?? 0);
    if (roll.text) lines.push(`${t.name}へ ${roll.text}`);
    if (!roll.ok) continue;
    const hit = damage(next, t.key, act.damage);
    next = hit.b;
    lines.push(...hit.lines);
  }
  return { b: next, lines, ...(d ? { dice: d } : {}) };
}
