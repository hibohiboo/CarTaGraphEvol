import { useState } from 'react';
import { turnOf, type BattleState, type Fighter } from '@cartagraph/core/game/battle.ts';
import { CountCell } from './CountCell.tsx';

/** マスの下端は −5。それより小さい者も −5 のマスに置く */
const LOW = -5;
/** マスの上端は 10（速さが 10 を超える者がいれば、その速さ） */
const HIGH = 10;

/** いちばん上のマスのカウント */
const highOf = (b: BattleState): number => Math.max(HIGH, ...b.fighters.map((f) => f.speed));

/** マスごとに、そこにいる者をまとめる。上（大きいカウント）から −5 まで */
const cellsOf = (b: BattleState): { count: number; fighters: Fighter[] }[] => {
  const alive = b.fighters.filter((f) => f.hp > 0);
  const high = highOf(b);
  return Array.from({ length: high - LOW + 1 }, (_, i) => high - i).map((count) => ({
    count,
    fighters: alive.filter((f) => Math.max(f.count, LOW) === count),
  }));
};

/**
 * カウントのマス（#115）：上が10、下が−5で、1カウント1マスを縦に並べる。0 以下のマスにいる者は、このラウンドはもう動かない。
 * 戦う者の印を、いまのカウントのマスに置く。同じマスの者は1つの印にまとめる。
 * 印を押すと、マスの右に吹き出しが開く。まとめた印なら中の者の印が並び、それを押すと名前が見える
 */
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
