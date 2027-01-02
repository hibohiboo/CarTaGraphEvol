import type { ReactNode } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Offer } from '@cartagraph/core/card/features.ts';
import type { Keeping } from '@cartagraph/core/card/keepsakes.ts';
import type { TrailScene } from '@cartagraph/core/game/footprint/trail.ts';
import { EndCardView } from '../../../components/card/EndCardView.tsx';
import { KeepsakeView } from '../../../components/card/KeepsakeView.tsx';
import { Pick } from '../../../components/pick/Pick.tsx';
import { Trail } from '../../../components/trail/Trail.tsx';

export function End({
  card,
  growth,
  hidden,
  trail,
  joined,
  lost,
  offers,
  grants,
  keepings,
  kept,
  note,
  debug,
  onAdopt,
  onAgain,
  exit,
  onBack,
}: {
  /** 酒場に残さないときは渡さない */
  card: { end: string; title: string; note?: string } | undefined;
  /** 経験点と、レベルを上げられる人。育つパーティーだけ */
  growth?: ReactNode;
  trail: TrailScene[];
  /** もう登録している仲間や、旅を終えた仲間は入れない */
  joined: string[];
  /** 亡くなった人の名前。いれば「もう一度」は出さない */
  lost: string[];
  /** 外しかけたカードを忘れないように、過去ログのあいだも外さずに隠す（#330） */
  hidden?: boolean;
  offers: Offer[];
  /** 話の中で選んだカード。ここでは選ばせない（#372） */
  grants: Offer[];
  keepings: Keeping[];
  /** 人の位置で引く */
  kept: Partial<Record<number, Card[]>>;
  note?: string | undefined;
  debug?: boolean;
  onAdopt: (by: number, cards: Card[]) => void;
  /** また受けられないときは渡さない */
  onAgain: (() => void) | undefined;
  exit: string;
  onBack: () => void;
}) {
  return (
    <div className="end" hidden={hidden}>
      {card ? (
        <div className="end-gain">
          <EndCardView {...card} />
        </div>
      ) : null}
      {growth}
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
      {grants.length > 0 ? <h2>もらった特徴のカード</h2> : null}
      {grants.map((g) => (
        <section key={g.by} className="growth" aria-label={`${g.name}がもらったカード`}>
          <Pick name={g.name} cards={g.cards} kept={g.cards} onKeep={() => undefined} />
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
          {exit}へ
        </button>
      </div>
    </div>
  );
}
