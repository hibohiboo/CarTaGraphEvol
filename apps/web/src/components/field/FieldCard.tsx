import type { TrailField } from '@cartagraph/core/game/trail.ts';
import '../card/card.css';
import './field.css';

/** 場のカード（#216）：シーンにある物や人。back を渡すと、裏返った面になる */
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
