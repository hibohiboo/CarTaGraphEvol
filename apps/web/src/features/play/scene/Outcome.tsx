import { CardView } from '../../../components/card/CardView.tsx';
import type { ReactNode } from 'react';
import { damageNote, FELL_NOTE } from '@cartagraph/core/game/messages.ts';
import type { Last } from '@cartagraph/core/game/play.ts';
import { debugMode } from '../../../lib/mode-store.ts';
import { issueUrl } from '../../../lib/github.ts';
import '../play.css';

/**
 * 場に置いた札と、場面の結果（children に文を渡す）。判定の出目と足した能力値（#72）・ダメージも見せる（#42・#100）。
 * 提案から足された結果なら、そう見せる。Issue の番号はデバッグモードのときだけ（#167）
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
      {/* 文を渡さないとき（メッセージの窓で読むとき、#50）は、ダメージの知らせも窓に出す */}
      {children && outcome.hurt ? <p className="hurt">{damageNote(outcome.hurt)}</p> : null}
      {children && last.fell ? <p className="hurt">{FELL_NOTE}</p> : null}
      {typeof outcome.from === 'number' ? (
        <p className="origin">
          提案から
          {/* Issue の番号は、デバッグモードのときだけ添える（#167） */}
          {debugMode.load() ? (
            <>
              （<a href={issueUrl(outcome.from)}>#{outcome.from}</a>）
            </>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
