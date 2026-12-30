import type { Card } from '@cartagraph/core/card/types.ts';
import { canFlee } from '@cartagraph/core/game/progress/act.ts';
import { canReplay } from '@cartagraph/core/scenario/ending.ts';
import { gmMode } from '../../lib/mode-store.ts';
import { AllyDock } from './battle/AllyDock.tsx';
import { BattleDock } from './battle/BattleDock.tsx';
import { HandDock } from './hand/HandDock.tsx';
import type { PartyHand } from './hand/HandWithParty.tsx';
import { FateDock } from './fate/FateDock.tsx';
import { End } from './end/End.tsx';
import { exitOf } from './end/exit.ts';
import type { usePlay } from './usePlay.ts';

/** GM モードや、名簿の外で試しているときは、結末カードは残さず（#211）、亡くなった人も名簿に残り（#259）、どの依頼もまた遊べる */
function leftBy({ play, beat, lost, again }: ReturnType<typeof usePlay>, trial: boolean) {
  if (trial) return { card: undefined, lost: [], onAgain: again };
  return {
    card: { end: beat.title, title: play.scenario.title },
    lost,
    onAgain: canReplay(play.scenario, play.beatId) ? again : undefined,
  };
}

export function PlayDock({
  p,
  writing,
  hideEnd,
  who,
  onWriting,
  onBack,
  onAdopt,
  newcomers,
  note,
  debug,
  trial,
}: {
  p: ReturnType<typeof usePlay>;
  writing: boolean;
  hideEnd: boolean;
  who: PartyHand;
  onWriting: (writing: boolean) => void;
  onBack: () => void;
  onAdopt: (by: number, cards: Card[]) => void;
  newcomers: string[] | undefined;
  note: string | undefined;
  debug?: boolean;
  trial: boolean;
}) {
  const { play, beat } = p;
  if (beat.end) {
    return (
      <End
        {...leftBy(p, trial || gmMode.load())}
        exit={exitOf(trial)}
        hidden={hideEnd}
        trail={p.trail}
        joined={newcomers ?? []}
        offers={p.offers}
        grants={p.grants}
        keepings={p.keepings}
        kept={p.kept}
        note={note}
        debug={debug}
        onAdopt={(by, cards) => {
          p.keep(by, cards);
          onAdopt(by, cards);
        }}
        onBack={onBack}
      />
    );
  }
  if (play.now.in === 'trial') {
    return <FateDock failed={play.now.failed !== undefined} who={who} onRoll={p.fate} />;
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
  if (play.now.in === 'battle')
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
