import type { Card } from '@cartagraph/core/card/types.ts';
import type { Offer } from '@cartagraph/core/card/features.ts';
import { Pick } from './Pick.tsx';

/** 結末で、この冒険で得る札を、1人1枚選ぶ（#201、試作） */
export function Growth({
  offers,
  isTaken,
  onAdopt,
}: {
  offers: Offer[];
  isTaken: (by: number, card: Card) => boolean;
  onAdopt: (by: number, card: Card) => void;
}) {
  return (
    <>
      <h2>この冒険で得たもの</h2>
      {offers.map((offer) => (
        <section className="growth" key={offer.by} aria-label={`${offer.name}の札`}>
          <Pick
            offer={offer}
            taken={offer.cards.find((c) => isTaken(offer.by, c))}
            onTake={(card) => {
              onAdopt(offer.by, card);
            }}
          />
        </section>
      ))}
    </>
  );
}
