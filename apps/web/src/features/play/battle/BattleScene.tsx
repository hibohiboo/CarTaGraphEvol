import { useContext, type ReactNode } from 'react';
import {
  memberIndexOf,
  type BattleState,
  type Fighter,
} from '@cartagraph/core/game/battle/battle.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import { faceArtOf } from '../../../components/face/faces.ts';
import { TalkFaces } from '../../../components/talk/faces.ts';
import { CARD_ARTS } from '../../../components/world/arts.ts';
import type { Sheet } from '../usePlay.ts';
import { BattleBoard } from './BattleBoard.tsx';

/** 文に押し出されて、敵が手札の陰に隠れないように、シーンの描写は出さず、ボードをいちばん上に置く（#115） */
export function BattleScene({
  play,
  battle,
  sheetOf,
  target,
  onTarget,
  children,
}: {
  play: Play;
  battle: BattleState;
  sheetOf: (key: string) => Sheet | undefined;
  target: string | undefined;
  onTarget: (key: string) => void;
  children?: ReactNode;
}) {
  const faces = useContext(TalkFaces);
  const artOf = (f: Fighter): string | undefined => {
    if (f.side === 'foe') return f.world && CARD_ARTS[f.world]?.icon;
    const member = play.party[memberIndexOf(f.key) ?? -1];
    return member ? faceArtOf(member.character)?.icon : faces[f.name]?.icon;
  };
  return (
    <>
      <div className="battle-scene" inert={Boolean(children)}>
        {/* 題は次のシーンのものなので出さない */}
        {play.now.in === 'battle' ? <h1>{currentBeat(play).title}</h1> : null}
        <BattleBoard
          battle={battle}
          artOf={artOf}
          sheetOf={sheetOf}
          target={target}
          onTarget={onTarget}
        />
      </div>
      {children ? (
        <dialog open className="battle-modal" aria-label="戦闘の知らせ">
          <div className="battle-modal-panel">{children}</div>
        </dialog>
      ) : null}
    </>
  );
}
