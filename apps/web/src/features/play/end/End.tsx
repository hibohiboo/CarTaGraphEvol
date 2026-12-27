import type { Card } from '@cartagraph/core/card/types.ts';
import type { Offer } from '@cartagraph/core/card/features.ts';
import type { Keeping } from '@cartagraph/core/card/keepsakes.ts';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { EndCardView } from '../../../components/card/EndCardView.tsx';
import { KeepsakeView } from '../../../components/card/KeepsakeView.tsx';
import { Pick } from '../../../components/pick/Pick.tsx';
import { Trail } from '../../../components/trail/Trail.tsx';

/**
 * 結末：結末カード（#211）と、旅路ボード（#213）を見せ、もう一度かシナリオ選びへ。
 * 仲間が冒険者として酒場に登録されたら（#147）、そう知らせる。
 * 特徴を見つけていたら（#161）、冒険者デッキに加えるカードを、1人ずつ選ばせる（#201）。思い出のカード（#222）は、見せるだけ
 */
export function End({
  card,
  trail,
  joined,
  lost,
  offers,
  keepings,
  kept,
  note,
  debug,
  onAdopt,
  onAgain,
  onBack,
}: {
  /** 結末カード（#211）：結末と依頼の題。酒場に残さないときは渡さない */
  card: { end: string; title: string } | undefined;
  trail: TrailScene[];
  /** 新しく酒場に登録された仲間（#147）の名前。もう登録している仲間や、旅を終えた仲間は入れない */
  joined: string[];
  /** 亡くなった人の名前（#209）。いれば「もう一度」は出さない */
  lost: string[];
  /** 見つけた特徴（#161）を、見つけた人ごとに */
  offers: Offer[];
  /** 見つけた思い出のカード（#222）を、見つけた人ごとに */
  keepings: Keeping[];
  /** もう決めた人が、冒険者デッキに加えたカード。人の位置で引く */
  kept: Partial<Record<number, Card[]>>;
  /** 冒険の記憶（#205）に残せなかったときや、残りが少ないときの知らせ */
  note?: string | undefined;
  /** デバッグモード（#165）なら、旅路ボードに、どのカードで特徴が見つかったかを出す */
  debug?: boolean;
  onAdopt: (by: number, cards: Card[]) => void;
  /** また受けられないとき（#211）は渡さない */
  onAgain: (() => void) | undefined;
  onBack: () => void;
}) {
  return (
    <div className="end">
      {card ? (
        <div className="end-gain">
          <EndCardView {...card} />
        </div>
      ) : null}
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
        <section key={offer.by} className="growth" aria-label={`${offer.name}のカード`}>
          <Pick
            name={offer.name}
            cards={offer.cards}
            kept={kept[offer.by]}
            onKeep={(cards) => {
              onAdopt(offer.by, cards);
            }}
          />
        </section>
      ))}
      {keepings.length > 0 ? <h2>この冒険の思い出</h2> : null}
      {keepings.map((k) => (
        <section key={k.by} className="growth" aria-label={`${k.name}の思い出`}>
          {keepings.length > 1 ? <p className="end-note">{k.name}</p> : null}
          <div className="picks keepsakes">
            {k.cards.map((c) => (
              <KeepsakeView key={c.id} card={c} />
            ))}
          </div>
        </section>
      ))}
      {note ? <p className="end-note">{note}</p> : null}
      <h2>旅路ボード</h2>
      <Trail trail={trail} debug={debug} />
      <div className="row">
        {lost.length > 0 || !onAgain ? null : (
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
