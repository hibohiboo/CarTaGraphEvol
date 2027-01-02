import { lastOf } from '@cartagraph/core/game/footprint/footprint.ts';
import { battleOf, playedBeat } from '@cartagraph/core/game/play.ts';
import { placeOf } from '@cartagraph/core/game/party/split.ts';
import type { Message } from '@cartagraph/core/game/footprint/messages.ts';
import { flipsOf } from '@cartagraph/core/game/footprint/trail.ts';
import { BattleScene } from '../battle/BattleScene.tsx';
import type { TextEdits } from '../edit/useTextEdits.ts';
import type { usePlay } from '../usePlay.ts';
import { FateScene } from '../fate/FateScene.tsx';
import { EditScene } from './EditScene.tsx';
import { FlipCutIn } from '../flip/FlipCutIn.tsx';
import { ListenScene } from './ListenScene.tsx';
import { SceneTitle } from './SceneTitle.tsx';
import { StoryScene } from './StoryScene.tsx';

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
  const played = playedBeat(play);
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
      <BattleScene
        play={play}
        battle={board}
        sheetOf={p.sheetOf}
        target={p.target}
        onTarget={p.setTarget}
      >
        {listen}
      </BattleScene>
    );
  }
  if (play.now.in === 'trial' && !listen) return <FateScene play={play} />;
  if (!listen) return <StoryScene play={play} fill={fill} ed={ed} />;
  if (p.entering) {
    return (
      <>
        <SceneTitle title={p.beat.title} place={placeOf(play)} />
        {listen}
      </>
    );
  }
  return (
    <>
      {/* 応えを読み終えるまでは、移った先の題を見せない（#215） */}
      <SceneTitle title={played.title} place={placeOf(play, played)} />
      <FlipCutIn flips={flipsOf(play)} />
      {listen}
    </>
  );
}
