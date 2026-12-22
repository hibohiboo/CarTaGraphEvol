import { ChoiceCard } from '../../../components/card/ChoiceCard.tsx';
import { INN } from './art.ts';
import '../home.css';

/** 「遊ぶ」を開いたところ（#195）：酒場の札が1枚。押すと酒場に入り、下のメニューは隠れる */
export function Door({ onEnter }: { onEnter: () => void }) {
  return (
    <section className="home">
      <h1>遊ぶ</h1>
      <div className="hand tall inn-door">
        <ChoiceCard
          picture={<img src={INN.inn.icon} alt="" aria-hidden />}
          name={INN.inn.label}
          onChoose={onEnter}
        />
      </div>
    </section>
  );
}
