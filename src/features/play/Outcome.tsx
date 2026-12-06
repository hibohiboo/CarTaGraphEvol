import { CardView } from '../../components/CardView.tsx';
import type { ReactNode } from 'react';
import type { Card } from '../../domain/card/types.ts';
import type { Outcome as OutcomeData } from '../../domain/scenario/types.ts';
import './play.css';

/** 場に置いた札と、場面の応え（children に文を渡す）。提案から足された応えなら、その Issue 番号も見せる */
export function Outcome({
  card,
  outcome,
  children,
}: {
  card: Card;
  outcome: OutcomeData;
  children: ReactNode;
}) {
  return (
    <div className="outcome">
      <div className="field">
        <CardView card={card} />
        <p className="played">「{card.name}」を出した</p>
      </div>
      {children}
      {typeof outcome.from === 'number' ? (
        <p className="origin">#{outcome.from} の提案から</p>
      ) : null}
    </div>
  );
}
