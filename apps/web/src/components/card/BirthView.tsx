import type { Birth } from '@cartagraph/core/card/types.ts';
import './card.css';

/** 種類の代わりに「生まれ」と書く */
export function BirthView({ birth }: { birth: Birth }) {
  return (
    <div className="card birth">
      <span className="card-top">
        <i>家</i>
        生まれ
      </span>
      <span className="card-name">{birth.name}</span>
      <span className="card-text">{birth.text}</span>
      <span className="card-note">{birth.topics.join('・')}の判定に＋1</span>
    </div>
  );
}
