import { CardView } from '../../../components/card/CardView.tsx';
import type { ReactNode } from 'react';
import type { Last } from '@cartagraph/core/game/play.ts';
import '../play.css';

/**
 * 場に置いた札と、場面の応え（children に文を渡す）。判定の出目と足した能力値（#72）・傷も見せる（#42）。
 * 提案から足された応えなら、その Issue 番号も見せる
 */
export function Outcome({ last, children }: { last: Last; children?: ReactNode }) {
  const { card, outcome, roll } = last;
  return (
    <div className="outcome">
      <div className="field">
        <CardView card={card} />
        <p className="played">「{card.name}」を出した</p>
      </div>
      {roll ? (
        <p className={roll.ok ? 'roll is-ok' : 'roll is-ng'}>
          判定 2d6＋{card.kind}：{roll.dice[0]}＋{roll.dice[1]}＋{roll.bonus}＝
          {roll.dice[0] + roll.dice[1] + roll.bonus}（{roll.target}以上で成功）……
          {roll.ok ? '成功' : '失敗'}
        </p>
      ) : null}
      {children}
      {/* 文を渡さないとき（メッセージの窓で読むとき、#50）は、傷の知らせも窓に出す */}
      {children && outcome.hurt ? <p className="hurt">傷を{outcome.hurt}つ負った</p> : null}
      {children && last.fell ? <p className="hurt">傷が重なり、もう進めない……</p> : null}
      {typeof outcome.from === 'number' ? (
        <p className="origin">#{outcome.from} の提案から</p>
      ) : null}
    </div>
  );
}
