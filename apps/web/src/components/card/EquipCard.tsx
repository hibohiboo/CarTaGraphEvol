import { bonusText, type Equip } from '@cartagraph/core/game/gear.ts';
import './card.css';

/** 装備のカード（#111）：部位と「装備中」のタグ・名前・文・変わる値 */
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
