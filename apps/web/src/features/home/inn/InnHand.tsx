import type { ReactNode } from 'react';
import { PlaceCard } from '../../../components/party/PlaceCard.tsx';
import type { Art } from '../../../components/credit/credit.ts';
import '../../../components/hand/hand.css';

/** 取り返しがつくので、シナリオの手札のように選んでから出すのではなく、1回押すだけで移る（#195） */
export function InnHand<P extends string>({
  arts,
  places,
  low,
  onPut,
  party,
}: {
  arts: Record<P, Art>;
  places: P[];
  /** 上に読むものがあるページでは、カードを低く持つ */
  low: boolean;
  onPut: (place: P) => void;
  /** 閉じていれば省く */
  party?: ReactNode;
}) {
  return (
    <div className="hand-dock">
      {party}
      <div className={low ? 'tall places is-low' : 'tall places'}>
        {places.map((id) => (
          <PlaceCard
            key={id}
            art={arts[id]}
            {...(id === 'party' ? { open: Boolean(party) } : {})}
            onPut={() => {
              onPut(id);
            }}
          />
        ))}
      </div>
    </div>
  );
}
