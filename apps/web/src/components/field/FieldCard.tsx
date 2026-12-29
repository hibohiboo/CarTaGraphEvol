import type { TrailField } from '@cartagraph/core/game/footprint/trail.ts';
import '../card/card.css';
import './field.css';

export function FieldCard({ face, back }: { face: TrailField['front']; back?: boolean }) {
  return (
    <div className={back ? 'card field-card is-back' : 'card field-card'}>
      <span className="card-top">
        <i>場</i>
      </span>
      <span className="card-name">{face.name}</span>
      <span className="card-text">{face.text}</span>
    </div>
  );
}
