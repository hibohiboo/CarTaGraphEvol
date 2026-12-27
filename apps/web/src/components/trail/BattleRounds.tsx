import type { TrailRound } from '@cartagraph/core/game/trail.ts';

/** 戦闘のシーンのラウンド（#106）。ラウンドごとに開くと、起きたことが並ぶ。features は、デバッグモードで見せる、戦闘で見つけた特徴（#201） */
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
