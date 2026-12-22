import { HandScroll } from '../../../components/hand/HandScroll.tsx';
import type { PlaceItem } from '../../../components/hand/hand.tsx';
import { INN, type Place } from './art.ts';

/** 酒場の手札（#195）：行き先の札を画面の下に持ち、シナリオの手札と同じく、選んで出すと onPut が呼ばれる */
export function InnHand<P extends Place>({
  places,
  low,
  onPut,
}: {
  places: P[];
  /** 上に読むものがあるページでは、札を低く持つ */
  low: boolean;
  onPut: (place: P) => void;
}) {
  const items = places.map((id): PlaceItem & { id: P } => {
    const { label, icon } = INN[id];
    return { type: 'place', id, name: label, icon };
  });
  return (
    <div className="hand-dock">
      <HandScroll
        items={items}
        low={low}
        onPlay={(it) => {
          onPut(it.id);
        }}
      />
    </div>
  );
}
