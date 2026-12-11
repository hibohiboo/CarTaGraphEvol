import type { ReactNode } from 'react';
import type { Play } from '@cartagraph/core/game/play.ts';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import { BattleBoard } from './BattleBoard.tsx';

/**
 * 戦闘の場面（#115）：場面の文は出さず、盤をいちばん上に置く（文に押し出されて、敵が手札の陰に隠れないように）。
 * 場面の文と、直前の手の知らせは「読み返す」で読む。
 * 知らせ（children）は、盤の手前の窓に出す。盤を見たまま読めるので、戦いが途切れない。読むあいだ盤は押せない
 */
export function BattleScene({
  play,
  target,
  onTarget,
  onReread,
  children,
}: {
  play: Play;
  target: string | undefined;
  onTarget: (key: string) => void;
  onReread: () => void;
  children?: ReactNode;
}) {
  if (!play.battle) return null;
  return (
    <>
      <div className="battle-scene" inert={Boolean(children)}>
        <h1>{currentBeat(play).title}</h1>
        <BattleBoard battle={play.battle} target={target} onTarget={onTarget} />
        <button type="button" className="secondary reread" onClick={onReread}>
          読み返す
        </button>
      </div>
      {children ? (
        <dialog open className="battle-modal" aria-label="戦闘の知らせ">
          <div className="battle-modal-panel">{children}</div>
        </dialog>
      ) : null}
    </>
  );
}
