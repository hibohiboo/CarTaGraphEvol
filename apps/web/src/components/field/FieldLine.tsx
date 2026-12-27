import type { TrailField } from '@cartagraph/core/game/trail.ts';
import { FieldCard } from './FieldCard.tsx';

/** 場所を押したときに見せる、場のカード（#216）：はじめの面と、裏返っていればそのあとの面 */
export function FieldLine({ field: { front, back } }: { field: TrailField }) {
  return (
    <li className="field-line">
      <div className="trail-card tall">
        <FieldCard face={front} />
      </div>
      {back ? (
        <>
          <span className="trail-arrow" role="presentation">
            →
          </span>
          <div className="trail-card tall">
            <FieldCard face={back} back />
          </div>
        </>
      ) : null}
      <span className="trail-note">{(back ?? front).text}</span>
    </li>
  );
}
