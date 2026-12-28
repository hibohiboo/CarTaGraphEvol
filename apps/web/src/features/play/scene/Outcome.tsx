import type { ReactNode } from 'react';
import { abilityOf } from '@cartagraph/core/card/character.ts';
import { damageNote, FELL_NOTE } from '@cartagraph/core/game/messages.ts';
import { signed } from '@cartagraph/core/signed.ts';
import type { Last } from '@cartagraph/core/game/play.ts';
import { debugMode } from '../../../lib/mode-store.ts';
import { issueUrl } from '../../../lib/github.ts';
import '../play.css';

/** 出したカードは「旅路ボード」に残るので、ここには出さない（#215） */
export function Outcome({ last, children }: { last: Last; children?: ReactNode }) {
  const { card, outcome, roll } = last;
  return (
    <div className="outcome">
      {roll ? (
        <p className={roll.ok ? 'roll is-ok' : 'roll is-ng'}>
          判定 2d6＋{abilityOf(card.kind)}：{roll.dice[0]}＋{roll.dice[1]}
          {signed(roll.bonus)}＝{roll.dice[0] + roll.dice[1] + roll.bonus}（{roll.target}
          以上で成功）……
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
