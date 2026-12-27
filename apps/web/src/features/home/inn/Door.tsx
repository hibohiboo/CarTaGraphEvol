import { ChoiceCard } from '../../../components/card/ChoiceCard.tsx';
import { Credits } from '../../../components/credit/Credits.tsx';
import { TO_HAND } from '../../../components/party/places.ts';
import { INN } from './art.ts';
import '../home.css';

/** 「遊ぶ」を開いたところ（#195）：酒場のカードが1枚。押すと酒場に入り、下のメニューは隠れる。酒場の絵の利用素材も、よく見る酒場の中ではなく、ここに置く */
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
      <Credits credits={[...Object.values(INN), TO_HAND].map((a) => a.credit)} />
    </section>
  );
}
