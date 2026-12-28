import type { Card } from '../../card/types.ts';
import type { Dice } from '../dice.ts';
import type { Member } from '../members.ts';

/** 数字はどれも仮（#209） */

const NEED_AT_ZERO_HP = 5;
const CARDS_PER_BONUS = 3;

export interface FateCheck {
  minus: number;
  bonus: number;
  needs: number;
}

export const fateOf = ({ hp, character }: Member): FateCheck => {
  const minus = Math.max(0 - hp, 0);
  const bonus = Math.ceil((character.features?.length ?? 0) / CARDS_PER_BONUS);
  return { minus, bonus, needs: NEED_AT_ZERO_HP + minus };
};

const survives = (c: FateCheck, d: Dice): boolean => d[0] + d[1] + c.bonus >= c.needs;

export const isDead = (m: Member): boolean => m.fate?.dead === true;

export function nextPendingFate(members: Member[]): number | undefined {
  const at = members.findIndex((m) => m.hp <= 0 && !m.fate?.saved && !m.fate?.dead);
  return at < 0 ? undefined : at;
}

export interface Route {
  to?: string | undefined;
  dead?: string | undefined;
  wiped?: string | undefined;
}

export function routeTo(members: Member[], { to, dead, wiped }: Route): string | undefined {
  if (members.every(isDead)) return wiped ?? dead ?? to;
  return members.some(isDead) ? (dead ?? to) : to;
}

/** 足跡にも、このカードで残す */
export const FATE: Card = {
  id: 'fate',
  name: '生死の境',
  kind: '力わざ',
  text: '倒れた者が、戻ってこられるか。',
};

export const RETRY: Card = {
  id: 'retry',
  name: '運命のカード',
  kind: '力わざ',
  text: 'まだ終われない。もう一度だけ、運命に抗う。',
};

type FateEnd = 'saved' | 'dead' | 'wait';

const endOf = (m: Member, ok: boolean, retried: boolean): FateEnd => {
  if (ok) return 'saved';
  return retried || m.fate?.retried ? 'dead' : 'wait';
};

function fateLines(name: string, c: FateCheck, d: Dice, end: FateEnd): string[] {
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

export function rollFate(m: Member, d: Dice, retried: boolean) {
  const check = fateOf(m);
  const end = endOf(m, survives(check, d), retried);
  const fate = {
    ...m.fate,
    ...(retried ? { retried: true } : {}),
    ...(end === 'wait' ? {} : { [end]: true }),
  };
  return { member: { ...m, fate }, end, lines: fateLines(m.character.name, check, d, end) };
}
