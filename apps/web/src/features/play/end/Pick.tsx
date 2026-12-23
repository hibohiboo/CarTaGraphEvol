import { useRef, useState } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Offer } from '@cartagraph/core/card/features.ts';
import { CardView } from '../../../components/card/CardView.tsx';

/**
 * 1人ぶん（#201）：気に入った札を何枚でも選んでから、「手札に加える」で決める。
 * 決めると取り消せないので、2段にする（決定 0046）。決めたあとは、選んだ札だけを残す
 */
export function Pick({
  offer,
  kept,
  onKeep,
}: {
  offer: Offer;
  /** もう決めていれば、手札に加えた札 */
  kept: Card[] | undefined;
  onKeep: (cards: Card[]) => void;
}) {
  const [chosen, setChosen] = useState<Card[]>([]);
  const decide = useRef<HTMLButtonElement>(null);
  if (kept) {
    return (
      <>
        <div className="picks">
          {kept.map((card) => (
            <CardView key={card.id} card={card} />
          ))}
        </div>
        <p className="found-taken">{offer.name}の手札に入った</p>
      </>
    );
  }
  return (
    <>
      <p className="end-note">{offer.name}の手札に加えたい札を、何枚でも選ぶ。</p>
      <div className="picks">
        {offer.cards.map((card) => (
          <CardView
            key={card.id}
            card={card}
            chosen={chosen.includes(card)}
            onPlay={() => {
              // 見つけた順のまま残す
              setChosen(offer.cards.filter((c) => chosen.includes(c) !== (c === card)));
              // 小さい画面では決めるボタンが下に隠れ、選んだだけで終えたように見えるので、見える所まで送る
              decide.current?.scrollIntoView({ block: 'nearest' });
            }}
          />
        ))}
      </div>
      <button
        ref={decide}
        type="button"
        disabled={chosen.length === 0}
        onClick={() => {
          onKeep(chosen);
        }}
      >
        手札に加える
      </button>
    </>
  );
}
