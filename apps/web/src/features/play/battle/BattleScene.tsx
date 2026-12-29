import type { ReactNode } from 'react';
import type { BattleState } from '@cartagraph/core/game/battle/battle.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import { BattleBoard } from './BattleBoard.tsx';

/** 文に押し出されて、敵が手札の陰に隠れないように、シーンの描写は出さず、ボードをいちばん上に置く（#115） */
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
        {/* 題は次のシーンのものなので出さない */}
        {play.now.in === 'battle' ? <h1>{currentBeat(play).title}</h1> : null}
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
