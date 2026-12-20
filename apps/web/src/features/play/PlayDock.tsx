import type { Card } from '@cartagraph/core/card/types.ts';
import { canFlee } from '@cartagraph/core/game/play.ts';
import { AllyDock } from './battle/AllyDock.tsx';
import { BattleDock } from './battle/BattleDock.tsx';
import { HandDock } from './hand/HandDock.tsx';
import { End } from './end/End.tsx';
import type { usePlay } from './usePlay.ts';

/** 画面の下：結末なら足跡と終わり方、戦闘なら技の札（#104）か指示する仲間の行動（#109）、ほかは手札（#11） */
export function PlayDock({
  p,
  writing,
  onWriting,
  onBack,
  onAdopt,
  debug,
}: {
  p: ReturnType<typeof usePlay>;
  writing: boolean;
  onWriting: (writing: boolean) => void;
  onBack: () => void;
  onAdopt: (by: number, card: Card) => void;
  debug?: boolean;
}) {
  const { play, beat } = p;
  if (beat.end) {
    return (
      <End
        trail={p.trail}
        joined={p.joined}
        found={p.found}
        debug={debug}
        onAdopt={onAdopt}
        onAgain={p.again}
        onBack={onBack}
      />
    );
  }
  const { turn } = p;
  if (turn?.command) {
    const by = turn.key.replace(/^ally:/, '');
    return (
      <AllyDock
        ally={turn}
        onMove={(name) => {
          p.move(by, name);
        }}
      />
    );
  }
  if (play.battle) return <BattleDock acts={p.acts} canFlee={canFlee(play)} onAct={p.act} />;
  return (
    <HandDock
      play={play}
      trail={p.trail}
      hand={p.hand}
      items={p.items}
      writing={writing}
      onWriting={onWriting}
      onPut={p.put}
      onUnfocus={p.unfocus}
    />
  );
}
