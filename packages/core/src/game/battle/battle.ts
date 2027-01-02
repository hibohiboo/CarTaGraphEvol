import type { Aim, Move, FighterSpec, Battle } from '../../scenario/types.ts';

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
  /** 1つの戦闘で1回だけの行動の名前と、技の id */
  usedMoves: string[];
  /** このラウンドに出した、回数の決まっている技の id */
  usedNow?: string[];
  /** 行動した回数 */
  done?: number;
  evade?: number;
  aim?: Aim;
  /** 世界観カードの id */
  world?: string;
  look?: string;
  /** 最後に攻撃してきた人の key */
  foughtBy?: string;
  command?: boolean;
  /** 次の自分の手番まで、敵はこの者を狙う */
  guarding?: boolean;
  armor?: number;
  power?: number;
  /** このラウンドのあいだ、下がっている防御 */
  stripped?: number;
  /** 次に受けるダメージを減らす */
  ward?: number;
  /** 次に受ける攻撃をかわす */
  dodging?: boolean;
  /** 次の攻撃が外れる */
  blinded?: boolean;
  /** このラウンドに、もう動きをじゃまされた。続けては効かない */
  hindered?: boolean;
  /** 次のラウンドのカウントから引く */
  late?: number;
}

export interface BattleState {
  round: number;
  /** 灯りがともっているあいだ、冒険者の当てる判定に足す */
  light?: number;
  /** 刃の印があるあいだ、冒険者のダメージに足す */
  edge?: number;
  /** 合図を出した人。次に攻撃する、ほかの冒険者が必ず当てる */
  cue?: string;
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

export const ORDER: Record<Side, number> = { pc: 0, ally: 1, foe: 2 };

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
      ...spec.foes.map((f, i) => ({
        ...fighter(`foe:${String(i)}`, 'foe', f.name, f, f.evade),
        ...(f.guard ? { armor: f.guard } : {}),
        ...(f.aim ? { aim: f.aim } : {}),
        ...(f.world ? { world: f.world } : {}),
        ...(f.look ? { look: f.look } : {}),
      })),
    ],
  };
}

export const alive = (f: Fighter): boolean => f.hp > 0;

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

export const update = (
  b: BattleState,
  key: string,
  change: (f: Fighter) => Fighter,
): BattleState => ({
  ...b,
  fighters: b.fighters.map((f) => (f.key === key ? change(f) : f)),
});

export const spendCount = (b: BattleState, key: string, count: number): BattleState =>
  update(b, key, (f) => ({ ...f, count: f.count - count }));

const isTurnFor = (f: Fighter, m: Move): boolean =>
  m.every === undefined || ((f.done ?? 0) + 1) % m.every === 0;

export const canMove = (f: Fighter, m: Move): boolean =>
  isTurnFor(f, m) && !(m.once && f.usedMoves.includes(m.name));

export const nextMoveOf = (f: Fighter): Move | undefined => f.moves.find((m) => canMove(f, m));

/** upto は、知らせの何行目までを読んだか。ダメージが、文より先にボードへ出ないようにする（#115） */
export interface Frame {
  upto: number;
  b: BattleState;
}

export const shiftFrames = (frames: Frame[], n: number): Frame[] =>
  frames.map((f) => ({ ...f, upto: f.upto + n }));

export const isPlayerControlled = (f: Fighter): boolean => f.side === 'pc' || f.command === true;

/** 読み始めは行動の前、行動の知らせを読み終えたら行動のあと、そのあとは敵と仲間の手番ごと（#115） */
export const framesOf = (
  before: BattleState,
  turn: { b: BattleState; lines: unknown[] },
  after: Frame[],
) => [
  { upto: 0, b: before },
  { upto: turn.lines.length, b: turn.b },
  ...shiftFrames(after, turn.lines.length),
];

/** 速さは、次のラウンドのカウントから効く */
export const refit = (b: BattleState, key: string, hero: Omit<Hero, 'name' | 'hp'>): BattleState =>
  update(b, key, (p) => ({ ...p, ...hero, hp: Math.min(p.hp, hero.maxHp) }));
