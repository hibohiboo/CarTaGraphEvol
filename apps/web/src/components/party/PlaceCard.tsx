import { ChoiceCard } from '../card/ChoiceCard.tsx';
import type { Art } from '../credit/credit.ts';
import './place.css';

/** 画面の下に持つ、アイコンのカード（#195）。押すとすぐに移るか、開く */
export function PlaceCard({
  art,
  open,
  onPut,
}: {
  art: Art;
  /** 開け閉めするカード（パーティー）なら、開いているか */
  open?: boolean;
  onPut: () => void;
}) {
  return (
    <ChoiceCard
      picture={<img src={art.icon} alt="" aria-hidden />}
      name={art.label}
      onChoose={onPut}
      {...(open === undefined ? {} : { chosen: open })}
    />
  );
}
