import type { Birth } from '@cartagraph/core/card/types.ts';
import { Glyph } from '../glyph/Glyph.tsx';
import './card.css';

/** はじめに選ぶ特徴。ほかの特徴とちがい、手札に入らず、種類も持たない（#376） */
export function BirthView({ birth }: { birth: Birth }) {
  return (
    <div className="card k-特徴">
      <span className="card-top">
        <Glyph of="特徴" />
        特徴
      </span>
      <span className="card-name">{birth.name}</span>
      <span className="card-text">{birth.text}</span>
      <span className="card-note">
        手札に入らず、いつも効く：{birth.topics.join('・')}の判定に＋1
      </span>
    </div>
  );
}
