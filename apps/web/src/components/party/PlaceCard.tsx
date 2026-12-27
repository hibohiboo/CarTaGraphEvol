import { ChoiceCard } from '../card/ChoiceCard.tsx';
import type { Art } from '../credit/credit.ts';
import './place.css';

export function PlaceCard({
  art,
  open,
  onPut,
}: {
  art: Art;
  /** 開け閉めするカードだけに渡す */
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
