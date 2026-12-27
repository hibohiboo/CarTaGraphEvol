import type { WorldCard } from '@cartagraph/core/world/world.ts';
import { artOf } from './arts.ts';
import './art.css';

/** 世界観カードの絵（#231）。どんな絵に差し替えても見えるように、冒険者の顔と同じ、明るい紙の枠に入れる */
export function WorldArt({ card }: { card: Pick<WorldCard, 'id' | 'kind'> }) {
  return (
    <span className={`world-art ${card.kind}`}>
      <img src={artOf(card).icon} alt="" aria-hidden />
    </span>
  );
}
