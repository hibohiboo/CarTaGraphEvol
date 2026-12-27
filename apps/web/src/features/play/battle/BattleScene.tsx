import type { ReactNode } from 'react';
import type { BattleState } from '@cartagraph/core/game/battle.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import { BattleBoard } from './BattleBoard.tsx';

/**
 * 戦闘のシーン（#115）：シーンの描写は出さず、盤をいちばん上に置く（文に押し出されて、敵が手札の陰に隠れないように）。
 * シーンの描写と、直前の手の知らせは、メニューの「読み返す」で読む（#141）。
 * 知らせ（children）は、盤の手前の窓に出す。盤を見たまま読めるので、戦いが途切れない。読むあいだ盤は押せない。
 * battle は、読んだところまでの盤の様子（#115）。ダメージは、文を読んでから盤に出る
 */
export function BattleScene({
  play,
  battle,
  target,
  onTarget,
  children,
}: {
  play: Play;
  battle: BattleState;
  target: string | undefined;
  onTarget: (key: string) => void;
  children?: ReactNode;
}) {
  return (
    <>
      <div className="battle-scene" inert={Boolean(children)}>
        {/* 勝敗がついてシーンを移ったあとも、知らせを読み終えるまで盤を出す。題は次のシーンのものなので出さない */}
        {play.battle ? <h1>{currentBeat(play).title}</h1> : null}
        <BattleBoard battle={battle} target={target} onTarget={onTarget} />
      </div>
      {children ? (
        <dialog open className="battle-modal" aria-label="戦闘の知らせ">
          <div className="battle-modal-panel">{children}</div>
        </dialog>
      ) : null}
    </>
  );
}
