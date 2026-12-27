import type { Keepsake } from '@cartagraph/core/card/types.ts';
import './card.css';

/** 手札には入らないので、種類の代わりに「思い出」と書く */
export function KeepsakeView({ card }: { card: Keepsake }) {
  return (
    <div className="card keepsake">
      <span className="card-top">
        <i>思</i>
        思い出
      </span>
      <span className="card-name">{card.name}</span>
      <span className="card-text">{card.text}</span>
    </div>
  );
}
