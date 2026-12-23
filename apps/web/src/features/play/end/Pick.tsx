import { useRef, useState } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Offer } from '@cartagraph/core/card/features.ts';
import { CardView } from '../../../components/card/CardView.tsx';

/**
 * 1人ぶん：札を選んでから、「手札に加える」で決める。決めると取り消せないので、2段にする（決定 0046）。
 * 決めたあとは、選んだ札だけを残す
 */
export function Pick({
  offer,
  taken,
  onTake,
}: {
  offer: Offer;
  taken: Card | undefined;
  onTake: (card: Card) => void;
}) {
  const [chosen, setChosen] = useState<Card>();
  const decide = useRef<HTMLButtonElement>(null);
  if (taken) {
    return (
      <>
        <div className="picks">
          <CardView card={taken} />
        </div>
        <p className="found-taken">{offer.name}の手札に入った</p>
      </>
    );
  }
  return (
    <>
      <p className="end-note">{offer.name}の手札に加える札を、1枚選ぶ。</p>
      <div className="picks">
        {offer.cards.map((card) => (
          <CardView
            key={card.id}
            card={card}
            chosen={card.id === chosen?.id}
            onPlay={() => {
              setChosen(card);
              // 小さい画面では決めるボタンが下に隠れ、選んだだけで終えたように見えるので、見える所まで送る
              decide.current?.scrollIntoView({ block: 'nearest' });
            }}
          />
        ))}
      </div>
      <button
        ref={decide}
        type="button"
        disabled={!chosen}
        onClick={() => {
          if (chosen) onTake(chosen);
        }}
      >
        手札に加える
      </button>
    </>
  );
}
