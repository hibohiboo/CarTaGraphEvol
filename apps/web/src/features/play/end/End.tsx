import type { Card } from '@cartagraph/core/card/types.ts';
import type { Offer } from '@cartagraph/core/card/features.ts';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { Pick } from './Pick.tsx';
import { Trail } from '../../../components/trail/Trail.tsx';

/**
 * 結末：場面ごとの足跡（#106）を見せ、もう一度かシナリオ選びへ。
 * 仲間が冒険者として酒場に登録されたら（#147）、そう知らせる。
 * 特徴を見つけていたら（#161）、手札に加える札を、1人ずつ選ばせる（#201）
 */
export function End({
  trail,
  joined,
  lost,
  offers,
  kept,
  note,
  debug,
  onAdopt,
  onAgain,
  onBack,
}: {
  trail: TrailScene[];
  /** 新しく酒場に登録された仲間（#147）の名前。もう登録している仲間や、旅を終えた仲間は入れない */
  joined: string[];
  /** 亡くなった人の名前（#209）。いれば「もう一度」は出さない */
  lost: string[];
  /** 見つけた特徴（#161）を、見つけた人ごとに */
  offers: Offer[];
  /** もう決めた人が、手札に加えた札。人の位置で引く */
  kept: Partial<Record<number, Card[]>>;
  /** 冒険の記憶（#205）に残せなかったときや、残りが少ないときの知らせ */
  note?: string | undefined;
  /** デバッグモード（#165）なら、足跡に、どの札で特徴が見つかったかを出す */
  debug?: boolean;
  onAdopt: (by: number, cards: Card[]) => void;
  onAgain: () => void;
  onBack: () => void;
}) {
  return (
    <div className="end">
      {joined.length > 0 ? (
        <p className="joined">
          {joined.join('と')}
          が、冒険者として酒場に登録された。パーティーに空きがあれば入り、無ければ控えになる。
        </p>
      ) : null}
      {lost.length > 0 ? (
        <p className="joined">{lost.join('と')}の名は、宿帳の「旅の終わり」に残る。</p>
      ) : null}
      {offers.length > 0 ? <h2>この冒険で見つけたもの</h2> : null}
      {offers.map((offer) => (
        <section key={offer.by} className="growth" aria-label={`${offer.name}の札`}>
          <Pick
            offer={offer}
            kept={kept[offer.by]}
            onKeep={(cards) => {
              onAdopt(offer.by, cards);
            }}
          />
        </section>
      ))}
      {note ? <p className="end-note">{note}</p> : null}
      <h2>足跡</h2>
      <Trail trail={trail} debug={debug} />
      <div className="row">
        {lost.length > 0 ? null : (
          <button type="button" onClick={onAgain}>
            もう一度
          </button>
        )}
        <button type="button" className="secondary" onClick={onBack}>
          シナリオ選びへ
        </button>
      </div>
    </div>
  );
}
