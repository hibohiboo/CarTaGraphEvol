import type { TrailRound } from '@cartagraph/core/game/trail.ts';

/** 戦闘の場面のラウンド（#106）。ラウンドごとに開くと、起きたことが並ぶ */
export function BattleRounds({ rounds }: { rounds: TrailRound[] }) {
  return (
    <ol className="trail-rounds">
      {rounds.map((r) => (
        <li key={r.round}>
          <details>
            <summary>ラウンド{r.round}</summary>
            <ul>
              {r.lines.map((l, i) => (
                <li key={`${String(i)}:${l}`}>{l}</li>
              ))}
            </ul>
          </details>
        </li>
      ))}
    </ol>
  );
}
