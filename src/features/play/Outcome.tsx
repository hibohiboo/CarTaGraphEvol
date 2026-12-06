import { CardView } from '../../components/CardView.tsx';
import type { Card } from '../../domain/card/types.ts';
import type { Outcome as OutcomeData } from '../../domain/scenario/types.ts';
import './play.css';
import { Prose } from './Prose.tsx';

/** 場に置いた札と、場面の応え。提案から足された応えなら、その Issue 番号も見せる */
export function Outcome({
  card,
  outcome,
  fill,
}: {
  card: Card;
  outcome: OutcomeData;
  fill: (t: string) => string;
}) {
  return (
    <div className="outcome">
      <div className="field">
        <CardView card={card} />
        <p className="played">「{card.name}」を出した</p>
      </div>
      <Prose lines={outcome.text} fill={fill} />
      {typeof outcome.from === 'number' ? (
        <p className="origin">#{outcome.from} の提案から</p>
      ) : null}
    </div>
  );
}
