import type { Birth } from '@cartagraph/core/card/types.ts';
import { Glyph } from '../glyph/Glyph.tsx';
import './card.css';

/**
 * はじめに選ぶ特徴。ほかの特徴とちがい、手札に入らず、種類も持たない。
 * 毎回目にするので、効き目は書かずにタグだけを付け、ルールで説明する（#376）
 */
export function BirthView({ birth }: { birth: Birth }) {
  return (
    <div className="card k-特徴">
      <span className="card-top">
        <Glyph of="特徴" />
        特徴
      </span>
      <span className="card-name">{birth.name}</span>
      <span className="card-text">{birth.text}</span>
      <span className="card-tags">
        {birth.topics.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </span>
    </div>
  );
}
