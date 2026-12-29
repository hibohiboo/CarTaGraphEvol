import type { Fighter } from '@cartagraph/core/game/battle/battle.ts';

/** 「狼A」のように英字・数字で終わる名前なら、それも添えて見分ける */
export const iconOf = (f: Fighter): string => {
  const tail = /[A-Za-zＡ-Ｚ0-9０-９]$/.exec(f.name)?.[0] ?? '';
  return f.name.slice(0, 1) + tail;
};

const SIDES = ['pc', 'ally', 'foe'] as const;

const sideMix = (fighters: Fighter[]): string => {
  let from = 0;
  const parts = SIDES.flatMap((side) => {
    const n = fighters.filter((f) => f.side === side).length;
    if (n === 0) return [];
    const to = from + (n / fighters.length) * 100;
    const part = `var(--side-${side}) ${String(from)}% ${String(to)}%`;
    from = to;
    return [part];
  });
  return `conic-gradient(${parts.join(', ')})`;
};

/** 敵は人とは限らないので、数に「人」は付けない（#115） */
export function CountIcon({
  fighters,
  next,
  pressed,
  onPress,
}: {
  fighters: Fighter[];
  next: boolean;
  pressed: boolean;
  onPress: () => void;
}) {
  const [head] = fighters;
  if (!head) return null;
  const names = fighters.map((f) => f.name).join('・');
  const many = fighters.length > 1;
  const cls = ['count-icon', `side-${head.side}`, many ? 'is-many' : '', next ? 'is-next' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <button
      type="button"
      className={cls}
      aria-pressed={pressed}
      aria-label={names}
      style={many ? { background: sideMix(fighters) } : undefined}
      onClick={onPress}
    >
      {many ? String(fighters.length) : iconOf(head)}
    </button>
  );
}
