import { useRef, useState } from 'react';
import { upText } from '@cartagraph/core/card/character.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import { CardView } from '../card/CardView.tsx';
import './pick.css';

/** 決めると取り消せないので、選ぶのと決めるのを2段にする（決定 0046） */
export function Pick({
  name,
  cards,
  kept,
  onKeep,
}: {
  name: string;
  cards: Card[];
  /** 無ければ、まだ決めていない */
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
            <CardView key={card.id} card={card} feature="found" note={upText(card)} />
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
            feature="found"
            note={upText(card)}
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
