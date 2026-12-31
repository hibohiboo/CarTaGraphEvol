import { ChoiceCard } from '../../../components/card/ChoiceCard.tsx';
import { Credits } from '../../../components/credit/Credits.tsx';
import { TO_HAND } from '../../../components/party/places.ts';
import { CITY, GUILD, INN } from './art.ts';
import '../home.css';

/** 絵の利用素材は、よく見る納屋裏や酒場の中ではなく、ここに置く */
export function Door({
  city,
  gm,
  onEnter,
}: {
  /** 出来合いのパーティーで遊ぶ街の名前 */
  city: string;
  gm: boolean;
  onEnter: (page: 'guild' | 'city' | 'top') => void;
}) {
  return (
    <section className="home">
      <h1>遊ぶ</h1>
      <div className="hand tall inn-door">
        <ChoiceCard
          picture={<img src={GUILD.guild.icon} alt="" aria-hidden />}
          name={GUILD.guild.label}
          onChoose={() => {
            onEnter('guild');
          }}
        />
        {gm ? (
          <>
            <ChoiceCard
              picture={<img src={CITY.city.icon} alt="" aria-hidden />}
              name={city}
              onChoose={() => {
                onEnter('city');
              }}
            />
            <ChoiceCard
              picture={<img src={INN.inn.icon} alt="" aria-hidden />}
              name={INN.inn.label}
              onChoose={() => {
                onEnter('top');
              }}
            />
          </>
        ) : null}
      </div>
      <Credits
        credits={[
          ...Object.values(GUILD),
          ...Object.values(CITY),
          ...Object.values(INN),
          TO_HAND,
        ].map((a) => a.credit)}
      />
    </section>
  );
}
