import { useRef, useState } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import { CardView } from '../card/CardView.tsx';
import './pick.css';

/**
 * 1人ぶん（#201）：気に入った札を何枚でも選んでから、「デッキに加える」で決める。要らなければ「どれも加えない」（#220）。
 * 決めると取り消せないので、2段にする（決定 0046）。決めたあとは、選んだ札だけを残す
 */
export function Pick({
  name,
  cards,
  kept,
  onKeep,
}: {
  /** 見つけた人の名前 */
  name: string;
  /** 見つけた札 */
  cards: Card[];
  /** もう決めていれば、冒険者デッキに加えた札 */
  kept: Card[] | undefined;
  onKeep: (cards: Card[]) => void;
}) {
  const [chosen, setChosen] = useState<Card[]>([]);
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
      <p className="end-note">{name}のデッキに加えたい札を、何枚でも選ぶ。</p>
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
      <div className="pick-decide">
        <button
          ref={decide}
          type="button"
          disabled={chosen.length === 0}
          onClick={() => {
            onKeep(chosen);
          }}
        >
          デッキに加える
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            if (window.confirm('どれも加えませんか？ この冒険で見つけた札は、もう選べません。'))
              onKeep([]);
          }}
        >
          どれも加えない
        </button>
      </div>
    </>
  );
}
