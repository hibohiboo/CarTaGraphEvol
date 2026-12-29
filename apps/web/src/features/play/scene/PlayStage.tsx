import { lastOf } from '@cartagraph/core/game/footprint/footprint.ts';
import { battleOf } from '@cartagraph/core/game/play.ts';
import type { Message } from '@cartagraph/core/game/footprint/messages.ts';
import { flipsOf } from '@cartagraph/core/game/footprint/trail.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { BattleScene } from '../battle/BattleScene.tsx';
import type { TextEdits } from '../edit/useTextEdits.ts';
import type { usePlay } from '../usePlay.ts';
import { FateScene } from '../fate/FateScene.tsx';
import { EditScene } from './EditScene.tsx';
import { FlipCutIn } from '../flip/FlipCutIn.tsx';
import { ListenScene } from './ListenScene.tsx';
import { StoryScene } from './StoryScene.tsx';

/** 応えを読み終えるまでは、移った先の題を見せない（#215） */
const playedAt = (play: Play): string | undefined =>
  play.scenario.beats[play.footprints.at(-1)?.beatId ?? play.beatId]?.title;

export function PlayStage({
  p,
  ed,
  listening,
  fill,
}: {
  p: ReturnType<typeof usePlay>;
  ed: TextEdits;
  listening: boolean;
  fill: (t: string) => string;
}) {
  const { play } = p;
  if (ed.editing) return <EditScene play={play} fill={fill} ed={ed} />;
  const listen = listening ? (
    <ListenScene
      last={p.entering ? undefined : lastOf(play)}
      messages={p.messages}
      at={p.at}
      show={(m: Message) => fill(ed.edited(m.path) ?? m.text)}
      onDone={p.doneReading}
      onAt={p.onAt}
    />
  ) : null;
  const board = listening ? p.board : battleOf(play);
  if (board) {
    return (
      <BattleScene play={play} battle={board} target={p.target} onTarget={p.setTarget}>
        {listen}
      </BattleScene>
    );
  }
  if (play.now.in === 'trial' && !listen) return <FateScene play={play} />;
  if (!listen) return <StoryScene play={play} fill={fill} ed={ed} />;
  if (p.entering) {
    return (
      <>
        <h1>{p.beat.title}</h1>
        {listen}
      </>
    );
  }
  return (
    <>
      <h1>{playedAt(play)}</h1>
      <FlipCutIn flips={flipsOf(play)} />
      {listen}
    </>
  );
}
