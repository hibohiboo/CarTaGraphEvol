import type { BattleState } from '@cartagraph/core/game/battle.ts';

/** 帯の右端のカウント。左端は 10（速さが 10 を超える者がいれば、その速さ） */
const LOW = -5;
const HIGH = 10;

/** 帯の左端：いちばん大きいカウント */
export const highOf = (b: BattleState): number => Math.max(HIGH, ...b.fighters.map((f) => f.speed));

/** カウントの、帯の上での位置（左から何 %）。左が大きく、右が小さい */
export const placeOf = (n: number, high: number): number =>
  ((high - Math.min(Math.max(n, LOW), high)) / (high - LOW)) * 100;

/**
 * カウントの帯の目盛り（#115）。行ごとの帯（FighterRow）と同じ幅で、上に置く。
 * 左がいちばん大きく、そこにいる者が次に動く。0 より右へ行った者は、このラウンドはもう動かない
 */
export function CountTrack({ battle }: { battle: BattleState }) {
  const high = highOf(battle);
  const ticks = [high, 5, 0, LOW];
  return (
    <div className="count-axis" aria-hidden>
      {ticks.map((t) => (
        <span key={t} className="count-tick" style={{ left: `${String(placeOf(t, high))}%` }}>
          {t}
        </span>
      ))}
    </div>
  );
}
