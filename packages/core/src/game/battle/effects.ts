import type { Act } from '../../card/types.ts';
import { alive, foesOf, pcsOf, turnOf, update, type BattleState, type Fighter } from './battle.ts';

/** ダメージのほかに、技が起こすこと（#416） */

export interface Turn {
  b: BattleState;
  lines: string[];
}

export const guardOf = (f: Fighter): number => Math.max((f.armor ?? 0) - (f.stripped ?? 0), 0);

const find = (b: BattleState, key: string): Fighter | undefined =>
  b.fighters.find((f) => f.key === key);

/** 防御では最低1が残る。引きつけなら、0にもなる */
const reduced = (f: Fighter, n: number, pierce: boolean): number => {
  const guard = pierce ? 0 : guardOf(f);
  return Math.max((guard > 0 ? Math.max(n - guard, 1) : n) - (f.ward ?? 0), 0);
};

/** HP はマイナスのまま持つ。深く倒れた人ほど、生死判定が難しく、大きな回復が要る（#209） */
export function damage(b: BattleState, key: string, raw: number, pierce = false): Turn {
  const f = find(b, key);
  if (!f) return { b, lines: [] };
  if (f.dodging) {
    return {
      b: update(b, key, (x) => ({ ...x, dodging: false })),
      lines: [`${f.name}は、攻撃をかわした`],
    };
  }
  const n = reduced(f, raw, pierce);
  const next = update(b, key, (x) => ({ ...x, ward: 0, hp: x.hp - n }));
  const lines = [
    ...(f.ward ? [`${f.name}は、攻撃を受け流した`] : []),
    ...(n > 0 || !f.ward ? [`${f.name}に${String(n)}のダメージ`] : []),
  ];
  return { b: next, lines: f.hp - n > 0 ? lines : [...lines, `${f.name}は倒れた`] };
}

/** このラウンドにもう動けない敵を足止めしたら、次のラウンドで遅れる */
const slowed = (f: Fighter, n: number): Partial<Fighter> =>
  f.count > 0 ? { count: f.count - n } : { late: n };

/** 続けて出せば敵が何もできなくなるので、遅らせるのと目くらましは、1体に1ラウンド1回だけ効く */
const disturbs = (act: Act): boolean => act.slow !== undefined || act.blind === true;

const disturbed = (f: Fighter, act: Act): Partial<Fighter> => ({
  hindered: true,
  ...(act.slow ? slowed(f, act.slow) : {}),
  ...(act.blind ? { blinded: true } : {}),
});

function disturb(f: Fighter, act: Act): { f: Fighter; told: string[] } {
  if (!disturbs(act)) return { f, told: [] };
  if (f.hindered) return { f, told: [`${f.name}には、もう効かない`] };
  const slowTold = act.all ? '動きがにぶった' : '足が止まった';
  return {
    f: { ...f, ...disturbed(f, act) },
    told: [`${f.name}の${act.blind ? '目がくらんだ' : slowTold}`],
  };
}

export function hinder(b: BattleState, key: string, act: Act): Turn {
  const was = find(b, key);
  if (!was || !alive(was)) return { b, lines: [] };
  const { f, told } = disturb(was, act);
  const next = act.strip ? { ...f, stripped: Math.max(f.stripped ?? 0, act.strip) } : f;
  const loose = guardOf(next) < guardOf(was) ? [`${was.name}に、攻撃が通りやすくなった`] : [];
  return { b: update(b, key, () => next), lines: [...told, ...loose] };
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

const lure = (b: BattleState, key: string, change: Partial<Fighter>, told: string): Turn => ({
  b: update(b, key, (f) => ({ ...f, guarding: true, ...change })),
  lines: [`${find(b, key)?.name ?? ''}は${told}`],
});

/** ダメージの無い技 */
export function support(b: BattleState, key: string, act: Act, targets: Fighter[]): Turn {
  if (act.slow) return daze(b, targets, act);
  if (act.light) return { b: { ...b, light: act.light }, lines: ['敵の姿が、よく見える'] };
  if (act.edge) return { b: { ...b, edge: act.edge }, lines: ['仲間の武器が、光を帯びた'] };
  if (act.cue) return { b: { ...b, cue: key }, lines: ['次に攻撃する仲間は、必ず当てる'] };
  if (act.ward) return lure(b, key, { ward: act.ward }, '前に出て、敵を引きつけている');
  if (act.dodge) return lure(b, key, { dodging: true }, '敵の動きを見すえ、さそっている');
  return { b, lines: [] };
}

const canDelay = (b: BattleState): boolean => foesOf(b).some((f) => !f.hindered);

/** 使いきった技が、いつまで使えないか */
export function spentFor(f: Fighter | undefined, act: Act): 'round' | 'battle' | undefined {
  if (act.once && f?.usedMoves.includes(act.id)) return 'battle';
  const now = f?.usedNow?.filter((id) => id === act.id).length ?? 0;
  return act.perRound !== undefined && now >= act.perRound ? 'round' : undefined;
}

/** 使っても何も起きない技や、もう出せない技は、出させない */
export function isUseful(b: BattleState, act: Act): boolean {
  if (spentFor(turnOf(b), act)) return false;
  if (act.damage > 0) return foesOf(b).length > 0;
  if (act.slow) return canDelay(b);
  if (act.light) return b.light === undefined;
  if (act.edge) return b.edge === undefined;
  if (act.cue) return b.cue === undefined && pcsOf(b).filter(alive).length > 1;
  return true;
}

export const freshened = (f: Fighter): Fighter => ({
  ...f,
  count: f.speed - (f.late ?? 0),
  stripped: 0,
  hindered: false,
  usedNow: [],
  late: 0,
});
