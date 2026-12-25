import type { TrailField } from '@cartagraph/core/game/trail.ts';
import { FieldCard } from '../../../components/field/FieldCard.tsx';
import './flip.css';

/** 札を出して場の札が裏返るところ（#216）。応えを読むあいだ、窓の上に出す */
export function FlipCutIn({ flips }: { flips: TrailField[] }) {
  if (flips.length === 0) return null;
  return (
    <div className="flip-row">
      {flips.map(({ id, front, back }) => (
        <div key={id} className="flip">
          <FieldCard face={front} />
          {back ? <FieldCard face={back} back /> : null}
        </div>
      ))}
    </div>
  );
}
