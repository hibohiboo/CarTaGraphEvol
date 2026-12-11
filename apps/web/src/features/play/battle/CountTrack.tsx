import { useState } from 'react';
import { turnOf, type BattleState, type Fighter } from '@cartagraph/core/game/battle.ts';
import { CountDetail } from './CountDetail.tsx';
import { CountIcon } from './CountIcon.tsx';

/** 帯の下端のカウント。上端は 10（速さが 10 を超える者がいれば、その速さ） */
const LOW = -5;
const HIGH = 10;

/** 帯の上端：いちばん大きいカウント */
const highOf = (b: BattleState): number => Math.max(HIGH, ...b.fighters.map((f) => f.speed));

/** カウントの、帯の上での位置（上から何 %）。上が大きく、下が小さい */
const placeOf = (n: number, high: number): number =>
  ((high - Math.min(Math.max(n, LOW), high)) / (high - LOW)) * 100;

/** 同じカウントの者をまとめる。カウントの大きい順 */
const groupsOf = (b: BattleState): { count: number; fighters: Fighter[] }[] => {
  const alive = b.fighters.filter((f) => f.hp > 0);
  if (alive.length === 0) return [];
  // 上から下へ、帯の上の順に並べる（並べ替えずに、大きいカウントから拾う）
  const top = Math.max(...alive.map((f) => f.count));
  const bottom = Math.min(...alive.map((f) => f.count));
  const counts = Array.from({ length: top - bottom + 1 }, (_, i) => top - i).filter((n) =>
    alive.some((f) => f.count === n),
  );
  return counts.map((count) => ({ count, fighters: alive.filter((f) => f.count === count) }));
};

/**
 * カウントの帯（#115）：上が10、下が−5の縦の帯に、戦う者の印を置く。0 より下は、このラウンドはもう動かない。
 * 同じカウントの者は1つの印にまとめ、押すと開く。開いた印をさらに押すと、名前が見える。
 * 帯と、開いた欄の2つを返す。盤（.battle-field）が、帯をカードの左に、欄をその下に置く
 */
export function CountTrack({ battle }: { battle: BattleState }) {
  const [open, setOpen] = useState<number | undefined>();
  const [named, setNamed] = useState<string | undefined>();
  const high = highOf(battle);
  const next = turnOf(battle);
  const groups = groupsOf(battle);
  const opened = groups.find((g) => g.count === open)?.fighters ?? [];
  const press = (g: { count: number; fighters: Fighter[] }) => {
    const single = g.fighters.length === 1 ? g.fighters[0]?.key : undefined;
    setOpen(open === g.count ? undefined : g.count);
    setNamed(single && single !== named ? single : undefined);
  };
  return (
    <>
      <div className="count-lane">
        <span className="count-done" style={{ top: `${String(placeOf(0, high))}%` }}>
          動き終わり
        </span>
        {[high, 5, 0, LOW].map((t) => (
          <span
            key={t}
            className={t === 0 ? 'count-tick is-zero' : 'count-tick'}
            style={{ top: `${String(placeOf(t, high))}%` }}
          >
            {t}
          </span>
        ))}
        {groups.map((g, i) => (
          <span
            key={g.count}
            className={i % 2 ? 'count-spot is-right' : 'count-spot'}
            style={{ top: `${String(placeOf(g.count, high))}%` }}
          >
            <CountIcon
              fighters={g.fighters}
              next={next !== undefined && g.fighters.includes(next)}
              pressed={open === g.count}
              onPress={() => {
                press(g);
              }}
            />
          </span>
        ))}
      </div>
      <CountDetail
        open={opened}
        named={battle.fighters.find((f) => f.key === named)}
        next={next}
        onName={(key) => {
          setNamed(key === named ? undefined : key);
        }}
      />
    </>
  );
}
