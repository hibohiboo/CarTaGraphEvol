import type { Act } from '../../card/types.ts';
import { alive, foesOf, update, type BattleState, type Fighter } from './battle.ts';

/** ダメージのほかに、技が起こすこと（#416） */

export interface Turn {
  b: BattleState;
  lines: string[];
}

export const guardOf = (f: Fighter): number => Math.max((f.armor ?? 0) - (f.stripped ?? 0), 0);

const find = (b: BattleState, key: string): Fighter | undefined =>
  b.fighters.find((f) => f.key === key);

/** 守りでは最低1が残る。引きつけなら、0にもなる */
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
      ...(slow > 0 ? [`${f.name}の${act.all ? '動きがにぶった' : '足が止まった'}`] : []),
      ...(loose ? [`${f.name}の守りが下がった`] : []),
    ],
  };
}

/** ダメージの無い技で、敵の動きを遅らせる */
function daze(b: BattleState, targets: Fighter[], act: Act): Turn {
  return targets.reduce<Turn>(
    (t, f) => {
      const next = hinder(t.b, f.key, act);
      return { b: next.b, lines: [...t.lines, ...next.lines] };
    },
    { b, lines: [] },
  );
}

/** ダメージの無い技 */
export function support(b: BattleState, key: string, act: Act, targets: Fighter[]): Turn {
  if (act.slow) return daze(b, targets, act);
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
  if (act.light) return b.light === undefined;
  const { slow = 0, damage: hurts } = act;
  if (hurts === 0 && slow > 0) return foesOf(b).some((f) => f.count > 0 || (f.late ?? 0) < slow);
  return foesOf(b).length > 0;
}

export const freshened = (f: Fighter): Fighter => ({
  ...f,
  count: f.speed - (f.late ?? 0),
  stripped: 0,
  late: 0,
});
