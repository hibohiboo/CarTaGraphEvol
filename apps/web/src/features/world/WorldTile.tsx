import { WORLD_KINDS, type WorldCard } from '@cartagraph/core/world/world.ts';
import { WorldArt } from '../../components/world/WorldArt.tsx';
import '../../components/card/card.css';

export function WorldTile({
  card,
  note,
  chosen,
  onPick,
}: {
  card: WorldCard;
  note: string;
  chosen: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      className={`card ${card.kind}${card.seed ? ' seed' : ''}${chosen ? ' chosen' : ''}`}
      aria-pressed={chosen}
      onClick={onPick}
    >
      <span className="card-top">
        {WORLD_KINDS[card.kind]}
        {card.seed ? <span className="world-seed">未定</span> : null}
      </span>
      <span className="card-name">{card.name}</span>
      <WorldArt card={card} />
      <span className="card-text">{card.text}</span>
      <span className="card-note">{note}</span>
    </button>
  );
}
