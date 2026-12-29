import { useState } from 'react';
import { turnOf, type BattleState, type Fighter } from '@cartagraph/core/game/battle/battle.ts';
import { CountCell } from './CountCell.tsx';

/** これより小さい者も、このマスに置く */
const LOWEST_CELL = -5;
/** 速さがこれを超える者がいれば、その速さまで伸ばす */
const HIGHEST_CELL = 10;

const highOf = (b: BattleState): number =>
  Math.max(HIGHEST_CELL, ...b.fighters.map((f) => f.speed));

const cellsOf = (b: BattleState): { count: number; fighters: Fighter[] }[] => {
  const alive = b.fighters.filter((f) => f.hp > 0);
  const high = highOf(b);
  return Array.from({ length: high - LOWEST_CELL + 1 }, (_, i) => high - i).map((count) => ({
    count,
    fighters: alive.filter((f) => Math.max(f.count, LOWEST_CELL) === count),
  }));
};

/** 0 以下のマスにいる者は、このラウンドはもう動かない */
export function CountTrack({ battle }: { battle: BattleState }) {
  const [open, setOpen] = useState<number | undefined>();
  const [named, setNamed] = useState<string | undefined>();
  const next = turnOf(battle);
  const cells = cellsOf(battle);
  const press = (g: { count: number; fighters: Fighter[] }) => {
    const single = g.fighters.length === 1 ? g.fighters[0]?.key : undefined;
    setOpen(open === g.count ? undefined : g.count);
    setNamed(single && single !== named ? single : undefined);
  };
  const namedOne = battle.fighters.find((f) => f.key === named);
  return (
    <ol className="count-lane">
      {cells.map((g) => (
        <CountCell
          key={g.count}
          count={g.count}
          fighters={g.fighters}
          next={next}
          open={open === g.count && (g.fighters.length > 1 || namedOne !== undefined)}
          named={namedOne}
          onPress={() => {
            press(g);
          }}
          onName={(key) => {
            setNamed(key === named ? undefined : key);
          }}
        />
      ))}
    </ol>
  );
}
