import { useState } from 'react';
import { turnOf, type BattleState, type Fighter } from '@cartagraph/core/game/battle.ts';
import { CountDetail } from './CountDetail.tsx';
import { CountIcon } from './CountIcon.tsx';

/** マスの上端は 10（速さが 10 を超える者がいれば、その速さ） */
const HIGH = 10;

/** いちばん上のマスのカウント */
const highOf = (b: BattleState): number => Math.max(HIGH, ...b.fighters.map((f) => f.speed));

/** 入るマス：1 以上はそのカウントのマス、0 以下はまとめて「動き終わり」のマス（0） */
const cellOf = (count: number): number => Math.max(count, 0);

/** マスごとに、そこにいる者をまとめる。上（大きいカウント）から、動き終わりのマス（0）まで */
const cellsOf = (b: BattleState): { count: number; fighters: Fighter[] }[] => {
  const alive = b.fighters.filter((f) => f.hp > 0);
  return Array.from({ length: highOf(b) + 1 }, (_, i) => highOf(b) - i).map((count) => ({
    count,
    fighters: alive.filter((f) => cellOf(f.count) === count),
  }));
};

/**
 * カウントのマス（#115）：上が10、下に向かって1まで、1カウント1マスで縦に並べ、いちばん下に「動き終わり」（0以下）のマスを置く。
 * 戦う者の印を、いまのカウントのマスに置く。同じマスの者は1つの印にまとめ、押すと開く。開いた印をさらに押すと、名前が見える。
 * マスの列と、開いた欄の2つを返す。盤（.battle-field）が、マスをカードの左に、欄をその下に置く
 */
export function CountTrack({ battle }: { battle: BattleState }) {
  const [open, setOpen] = useState<number | undefined>();
  const [named, setNamed] = useState<string | undefined>();
  const next = turnOf(battle);
  const cells = cellsOf(battle);
  const opened = cells.find((g) => g.count === open)?.fighters ?? [];
  const press = (g: { count: number; fighters: Fighter[] }) => {
    const single = g.fighters.length === 1 ? g.fighters[0]?.key : undefined;
    setOpen(open === g.count ? undefined : g.count);
    setNamed(single && single !== named ? single : undefined);
  };
  return (
    <>
      <ol className="count-lane">
        {cells.map((g) => (
          <li key={g.count} className={g.count > 0 ? 'count-cell' : 'count-cell is-done'}>
            <span className="count-num">{g.count > 0 ? g.count : '終'}</span>
            {g.fighters.length > 0 ? (
              <CountIcon
                fighters={g.fighters}
                next={next !== undefined && g.fighters.includes(next)}
                pressed={open === g.count}
                onPress={() => {
                  press(g);
                }}
              />
            ) : null}
          </li>
        ))}
      </ol>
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
