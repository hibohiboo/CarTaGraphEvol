import type { Act } from '../../card/types.ts';
import { alive, foesOf, pcsOf, update, type BattleState, type Fighter } from './battle.ts';

/** ダメージのほかに、技が起こすこと（#416） */

export interface Turn {
  b: BattleState;
  lines: string[];
}

export const guardOf = (f: Fighter): number => Math.max((f.armor ?? 0) - (f.stripped ?? 0), 0);

const find = (b: BattleState, key: string): Fighter | undefined =>
  b.fighters.find((f) => f.key === key);

/** 守りでは最低1が残る。受け流しなら、0にもなる */
const reduced = (f: Fighter, n: number): number => {
  const guard = guardOf(f);
  return Math.max((guard > 0 ? Math.max(n - guard, 1) : n) - (f.ward ?? 0), 0);
};

/** HP はマイナスのまま持つ。深く倒れた人ほど、生死判定が難しく、大きな回復が要る（#209） */
export function damage(b: BattleState, key: string, raw: number): Turn {
  const f = find(b, key);
  if (!f) return { b, lines: [] };
  const n = reduced(f, raw);
  const next = update(b, key, (x) => ({ ...x, ward: 0, hp: x.hp - n }));
  const lines = [
    ...(f.ward ? [`${f.name}は、攻撃を受け流した`] : []),
    ...(n > 0 || !f.ward ? [`${f.name}に${String(n)}のダメージ`] : []),
  ];
  return { b: next, lines: f.hp - n > 0 ? lines : [...lines, `${f.name}は倒れた`] };
}

/** このラウンドにもう動けない敵を足止めしたら、次のラウンドで遅れる */
const slowed = (f: Fighter, n: number): Fighter =>
  f.count > 0 ? { ...f, count: f.count - n } : { ...f, late: Math.max(f.late ?? 0, n) };

export function hinder(b: BattleState, key: string, act: Act): Turn {
  const f = find(b, key);
  if (!f || !alive(f)) return { b, lines: [] };
  const { slow = 0, strip = 0 } = act;
  const stripped = Math.max(f.stripped ?? 0, strip);
  const next = update(b, key, (x) => ({
    ...(slow > 0 ? slowed(x, slow) : x),
    ...(stripped > 0 ? { stripped } : {}),
  }));
  const loose = guardOf({ ...f, stripped }) < guardOf(f);
  return {
    b: next,
    lines: [
      ...(slow > 0 ? [`${f.name}の足が止まった`] : []),
      ...(loose ? [`${f.name}の守りが下がった`] : []),
    ],
  };
}

const wounded = (b: BattleState): Fighter[] =>
  pcsOf(b)
    .filter((f) => f.hp < f.maxHp)
    .toSorted((x, y) => y.maxHp - y.hp - (x.maxHp - x.hp));

/** 起き上がった人は、倒れる前の構えを解き、次のラウンドから動く */
const risenWith = (f: Fighter, hp: number): Fighter => ({
  ...f,
  hp,
  count: 0,
  guarding: false,
  ward: 0,
});

function heal(b: BattleState, n: number): Turn {
  const [f] = wounded(b);
  if (!f) return { b, lines: [] };
  const hp = Math.min(f.hp + n, f.maxHp);
  const up = f.hp <= 0 && hp > 0;
  return {
    b: update(b, f.key, (x) => (up ? risenWith(x, hp) : { ...x, hp })),
    lines: [
      `${f.name}のHPが${String(hp - f.hp)}回復した`,
      ...(up ? [`${f.name}は起き上がった`] : []),
    ],
  };
}

/** 敵をねらわない技 */
export function support(b: BattleState, key: string, act: Act): Turn {
  if (act.heal) return heal(b, act.heal);
  if (act.light) return { b: { ...b, light: act.light }, lines: ['敵の姿が、よく見える'] };
  const { ward } = act;
  if (!ward) return { b, lines: [] };
  const name = find(b, key)?.name ?? '';
  return {
    b: update(b, key, (f) => ({ ...f, guarding: true, ward })),
    lines: [`${name}は前に出て、敵を引きつけている`],
  };
}

/** 使っても何も起きない技は、出させない */
export function isUseful(b: BattleState, act: Act): boolean {
  if (act.heal) return wounded(b).length > 0;
  if (act.light) return b.light === undefined;
  return foesOf(b).length > 0;
}

export const freshened = (f: Fighter): Fighter => ({
  ...f,
  count: f.speed - (f.late ?? 0),
  stripped: 0,
  late: 0,
});
