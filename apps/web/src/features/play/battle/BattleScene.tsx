import type { ReactNode } from 'react';
import type { BattleState } from '@cartagraph/core/game/battle.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import { BattleBoard } from './BattleBoard.tsx';

/**
 * 戦闘のシーン（#115）：シーンの描写は出さず、ボードをいちばん上に置く（文に押し出されて、敵が手札の陰に隠れないように）。
 * シーンの描写と、直前の手の知らせは、メニューの「読み返す」で読む（#141）。
 * 知らせ（children）は、ボードの手前の窓に出す。ボードを見たまま読めるので、戦いが途切れない。読むあいだボードは押せない。
 * battle は、読んだところまでのボードの様子（#115）。ダメージは、文を読んでからボードに出る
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
        {/* 勝敗がついてシーンを移ったあとも、知らせを読み終えるまでボードを出す。題は次のシーンのものなので出さない */}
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
