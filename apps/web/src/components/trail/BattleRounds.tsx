import type { TrailRound } from '@cartagraph/core/game/footprint/trail.ts';

/** features は、デバッグモードで見せる */
export function BattleRounds({ rounds, features }: { rounds: TrailRound[]; features: string }) {
  return (
    <>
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
      {features ? <p className="trail-note">{features}</p> : null}
    </>
  );
}
