import { useRef, useState } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import { CardView } from '../card/CardView.tsx';
import './pick.css';

/**
 * 1人ぶん（#201）：初めはすべて加える形で、要らないカードを外してから決める（#220）。
 * 決めると取り消せないので、2段にする（決定 0046）。決めたあとは、選んだカードだけを残す
 */
export function Pick({
  name,
  cards,
  kept,
  onKeep,
}: {
  /** 見つけた人の名前 */
  name: string;
  /** 見つけたカード */
  cards: Card[];
  /** もう決めていれば、冒険者デッキに加えたカード */
  kept: Card[] | undefined;
  onKeep: (cards: Card[]) => void;
}) {
  const [chosen, setChosen] = useState(cards);
  const decide = useRef<HTMLButtonElement>(null);
  if (kept) {
    return (
      <>
        <div className="picks">
          {kept.map((card) => (
            <CardView key={card.id} card={card} />
          ))}
        </div>
        <p className="found-taken">
          {kept.length > 0 ? `${name}のデッキに入った` : 'どれも加えなかった'}
        </p>
      </>
    );
  }
  return (
    <>
      <p className="end-note">{name}のデッキに加えるカード。要らないカードは、押すと外せる。</p>
      <div className="picks">
        {cards.map((card) => (
          <CardView
            key={card.id}
            card={card}
            chosen={chosen.includes(card)}
            onPlay={() => {
              // 見つけた順のまま残す
              setChosen(cards.filter((c) => chosen.includes(c) !== (c === card)));
              // 小さい画面では決めるボタンが下に隠れ、選んだだけで終えたように見えるので、見える所まで送る
              decide.current?.scrollIntoView({ block: 'nearest' });
            }}
          />
        ))}
      </div>
      <button
        ref={decide}
        type="button"
        onClick={() => {
          onKeep(chosen);
        }}
      >
        {chosen.length > 0 ? 'デッキに加える' : 'どれも加えない'}
      </button>
    </>
  );
}
