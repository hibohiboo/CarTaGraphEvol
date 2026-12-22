import { ChoiceCard } from '../../../components/card/ChoiceCard.tsx';
import { INN, type Place } from './art.ts';
import '../../../components/hand/hand.css';
import './inn.css';

/**
 * 酒場の手札（#195）：行き先の札を画面の下に持つ。
 * 取り返しがつくので、シナリオの手札のように選んでから出すのではなく、1回押すだけで移る
 */
export function InnHand({
  places,
  low,
  onPut,
}: {
  places: Place[];
  /** 上に読むものがあるページでは、札を低く持つ */
  low: boolean;
  onPut: (place: Place) => void;
}) {
  return (
    <div className="hand-dock">
      <div className={low ? 'tall places is-low' : 'tall places'}>
        {places.map((id) => (
          <ChoiceCard
            key={id}
            picture={<img src={INN[id].icon} alt="" aria-hidden />}
            name={INN[id].label}
            onChoose={() => {
              onPut(id);
            }}
          />
        ))}
      </div>
    </div>
  );
}
