import type { ReactNode } from 'react';
import { PlaceCard } from '../../../components/party/PlaceCard.tsx';
import { INN, type Place } from './art.ts';
import '../../../components/hand/hand.css';

/**
 * 酒場の手札（#195）：行き先のカードを画面の下に持つ。
 * 取り返しがつくので、シナリオの手札のように選んでから出すのではなく、1回押すだけで移る。
 * 「パーティー」のカードは移らずに、手札のすぐ上に顔ぶれを開く（#197）
 */
export function InnHand({
  places,
  low,
  onPut,
  party,
}: {
  places: Place[];
  /** 上に読むものがあるページでは、カードを低く持つ */
  low: boolean;
  onPut: (place: Place) => void;
  /** 開いているパーティーの顔ぶれ。閉じていれば省く */
  party?: ReactNode;
}) {
  return (
    <div className="hand-dock">
      {party}
      <div className={low ? 'tall places is-low' : 'tall places'}>
        {places.map((id) => (
          <PlaceCard
            key={id}
            art={INN[id]}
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
