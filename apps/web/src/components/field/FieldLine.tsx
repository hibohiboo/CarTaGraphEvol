import type { TrailField } from '@cartagraph/core/game/footprint/trail.ts';
import { FieldCard } from './FieldCard.tsx';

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
