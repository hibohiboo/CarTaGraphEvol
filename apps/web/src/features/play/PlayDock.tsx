import type { Card } from '@cartagraph/core/card/types.ts';
import { canFlee } from '@cartagraph/core/game/play.ts';
import { AllyDock } from './battle/AllyDock.tsx';
import { BattleDock } from './battle/BattleDock.tsx';
import { HandDock } from './hand/HandDock.tsx';
import type { PartyHand } from './hand/HandWithParty.tsx';
import { FateDock } from './fate/FateDock.tsx';
import { End } from './end/End.tsx';
import type { usePlay } from './usePlay.ts';

/** 画面の下：生死判定ならその札（#209）、結末なら足跡と終わり方、戦闘なら技の札（#104）か指示する仲間の行動（#109）、ほかは手札（#11） */
export function PlayDock({
  p,
  writing,
  who,
  onWriting,
  onBack,
  onAdopt,
  newcomers,
  note,
  debug,
}: {
  p: ReturnType<typeof usePlay>;
  writing: boolean;
  who: PartyHand;
  onWriting: (writing: boolean) => void;
  onBack: () => void;
  onAdopt: (by: number, cards: Card[]) => void;
  /** 新しく酒場に登録された仲間の名前 */
  newcomers: string[] | undefined;
  note: string | undefined;
  debug?: boolean;
}) {
  const { play, beat } = p;
  if (beat.end) {
    return (
      <End
        trail={p.trail}
        joined={newcomers ?? []}
        lost={p.lost}
        offers={p.offers}
        kept={p.kept}
        note={note}
        debug={debug}
        onAdopt={(by, cards) => {
          p.keep(by, cards);
          onAdopt(by, cards);
        }}
        onAgain={p.again}
        onBack={onBack}
      />
    );
  }
  if (play.trial) {
    return <FateDock failed={play.trial.failed !== undefined} who={who} onRoll={p.fate} />;
  }
  const { turn } = p;
  if (turn?.command) {
    const by = turn.key.replace(/^ally:/, '');
    return (
      <AllyDock
        ally={turn}
        who={who}
        onMove={(name) => {
          p.move(by, name);
        }}
      />
    );
  }
  if (play.battle)
    return <BattleDock who={who} acts={p.acts} canFlee={canFlee(play)} onAct={p.act} />;
  return (
    <HandDock
      play={play}
      trail={p.trail}
      hand={p.hand}
      items={p.items}
      writing={writing}
      who={who}
      onWriting={onWriting}
      onPut={p.put}
      onUnfocus={p.unfocus}
    />
  );
}
