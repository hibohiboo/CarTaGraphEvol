import { bonusText, type Equip } from '@cartagraph/core/game/party/gear.ts';
import './card.css';

export function EquipCard({ equip: g }: { equip: Equip }) {
  const note = bonusText(g);
  return (
    <div className="card equip">
      <span className="card-top">
        <i>装</i>
        {g.tags.join('・')}
      </span>
      <span className="card-name">{g.name}</span>
      <span className="card-text">{g.text}</span>
      {note ? <span className="card-note">{note}</span> : null}
    </div>
  );
}
