import { useState } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import { CardView } from '../../../components/card/CardView.tsx';

/** 見つけた特徴（#161）：札と、見つけた人のパーティーの中の位置と名前 */
export interface FoundFeature {
  card: Card;
  by: number;
  name: string;
}

/** 見つけた特徴を並べ、冒険者に付けるかを、遊ぶ人が1枚ずつ選ぶ。付けた札は、付けたと見せる */
export function Features({
  found,
  onAdopt,
}: {
  found: FoundFeature[];
  onAdopt: (by: number, card: Card) => void;
}) {
  const [taken, setTaken] = useState<string[]>([]);
  const keyOf = (f: FoundFeature) => `${String(f.by)}:${f.card.id}`;
  return (
    <>
      <h2>見つけた特徴</h2>
      <p className="end-note">
        付けた特徴の札は、その冒険者の手札に入る。能力値は上限まで上がる。付けなくてもよい。
      </p>
      <div className="hand">
        {found.map((f) => (
          <div key={keyOf(f)} className="found">
            <CardView card={f.card} label={`${f.name}の特徴`} />
            {taken.includes(keyOf(f)) ? (
              <p className="found-taken">付けた</p>
            ) : (
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  onAdopt(f.by, f.card);
                  setTaken([...taken, keyOf(f)]);
                }}
              >
                付ける
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
