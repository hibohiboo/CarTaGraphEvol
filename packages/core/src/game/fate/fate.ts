import type { Card } from '../../card/types.ts';
import type { Dice } from '../dice.ts';
import type { Member } from '../members.ts';

/**
 * 生死判定（#209）：命の危険があるシナリオで倒れた人が、次のシーンへ進む前に振る。
 * 2d6＋冒険で得たカードの分が、要る目以上なら生き延びる。届かなければ、運命のカードで1回だけ振り直せる。
 * 数字はどれも仮
 */

/** HP がちょうど0で倒れたときに要る目。マイナスの量だけ上がる */
const FATE_BASE = 5;
/** 冒険で得たカードがこの枚数あるごとに、目に1を足す */
const CARDS_PER_BONUS = 3;

/** その人の生死判定。needs は要る目、minus は HP がどれだけマイナスか */
export interface FateCheck {
  minus: number;
  bonus: number;
  needs: number;
}

export const fateOf = ({ hp, character }: Member): FateCheck => {
  const minus = Math.max(0 - hp, 0);
  const bonus = Math.floor((character.features?.length ?? 0) / CARDS_PER_BONUS);
  return { minus, bonus, needs: FATE_BASE + minus };
};

const survives = (c: FateCheck, d: Dice): boolean => d[0] + d[1] + c.bonus >= c.needs;

export const isDead = (m: Member): boolean => m.fate?.dead === true;

/** 次に生死判定をする人の位置。HP が0以下で、まだ生死の決まっていない、先に並ぶ人 */
export function pendingOf(members: Member[]): number | undefined {
  const at = members.findIndex((m) => m.hp <= 0 && !m.fate?.saved && !m.fate?.dead);
  return at < 0 ? undefined : at;
}

/** 続くシーン（#209）。だれか亡くなったとき（dead）と、全滅したとき（wiped）の行き先は、書いてあれば替わる */
export interface Route {
  to?: string | undefined;
  dead?: string | undefined;
  wiped?: string | undefined;
}

/** だれが生きているかで、続くシーンを選ぶ。1人で遊んでいて亡くなったら、全滅になる */
export function routeTo(members: Member[], { to, dead, wiped }: Route): string | undefined {
  if (members.every(isDead)) return wiped ?? dead ?? to;
  return members.some(isDead) ? (dead ?? to) : to;
}

/** 生死判定のカード。足跡にも、このカードで残す */
export const FATE: Card = {
  id: 'fate',
  name: '生死の境',
  kind: '力',
  text: '倒れた者が、戻ってこられるか。',
};

/** 運命のカード：生死判定に失敗したとき、1つの依頼で1人1回だけ振り直せる */
export const RETRY: Card = {
  id: 'retry',
  name: '運命のカード',
  kind: '力',
  text: 'まだ終われない。もう一度だけ、運命に抗う。',
};

/** 振った結果：saved は生き延びた、dead は亡くなった、wait は運命のカードを待つ */
type FateEnd = 'saved' | 'dead' | 'wait';

const endOf = (m: Member, ok: boolean, retried: boolean): FateEnd => {
  if (ok) return 'saved';
  return retried || m.fate?.used ? 'dead' : 'wait';
};

/** 判定の知らせ */
function linesOf(name: string, c: FateCheck, d: Dice, end: FateEnd): string[] {
  const sum = d[0] + d[1] + c.bonus;
  const ends = {
    saved: `${name}は、命をつなぎとめた`,
    dead: `${name}は、息を引き取った……`,
    wait: `${name}の息が、細くなっていく……`,
  };
  return [
    `${name}の生死判定：2d6＋${String(c.bonus)}：${String(d[0])}＋${String(d[1])}＋${String(c.bonus)}＝${String(sum)}（目標値 ${String(c.needs)}）……${end === 'saved' ? '成功' : '失敗'}`,
    ends[end],
  ];
}

/** 1回振って、その人の生死を決める。retried なら、運命のカードを使った振り直し */
export function rollFate(m: Member, d: Dice, retried: boolean) {
  const check = fateOf(m);
  const end = endOf(m, survives(check, d), retried);
  const fate = {
    ...m.fate,
    ...(retried ? { used: true } : {}),
    ...(end === 'wait' ? {} : { [end]: true }),
  };
  return { member: { ...m, fate }, end, lines: linesOf(m.character.name, check, d, end) };
}
