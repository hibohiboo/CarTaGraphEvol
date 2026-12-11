import type { Play } from '@cartagraph/core/game/play.ts';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import { BattleBoard } from './BattleBoard.tsx';

/**
 * 戦闘の場面（#115）：場面の文は出さず、盤をいちばん上に置く（文に押し出されて、敵が手札の陰に隠れないように）。
 * 場面の文と、直前の手の知らせは「読み返す」で読む
 */
export function BattleScene({
  play,
  target,
  onTarget,
  onReread,
}: {
  play: Play;
  target: string | undefined;
  onTarget: (key: string) => void;
  onReread: () => void;
}) {
  if (!play.battle) return null;
  return (
    <>
      <h1>{currentBeat(play).title}</h1>
      <BattleBoard battle={play.battle} target={target} onTarget={onTarget} />
      <button type="button" className="secondary reread" onClick={onReread}>
        読み返す
      </button>
    </>
  );
}
