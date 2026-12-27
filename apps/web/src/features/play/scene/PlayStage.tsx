import type { Message } from '@cartagraph/core/game/messages.ts';
import { flipsOf } from '@cartagraph/core/game/trail.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { BattleScene } from '../battle/BattleScene.tsx';
import type { TextEdits } from '../edit/useTextEdits.ts';
import type { usePlay } from '../usePlay.ts';
import { FateScene } from '../fate/FateScene.tsx';
import { EditScene } from './EditScene.tsx';
import { FlipCutIn } from '../flip/FlipCutIn.tsx';
import { ListenScene } from './ListenScene.tsx';
import { StoryScene } from './StoryScene.tsx';

/** カードを出したシーンの題。応えを読み終えるまでは、移った先の題を見せない（#215） */
const playedAt = (play: Play): string | undefined =>
  play.scenario.beats[play.footprints.at(-1)?.beatId ?? play.beatId]?.title;

/**
 * 物語の舞台：文を直す・知らせを読む・シーンを見る、のどれかを出す。
 * 戦闘の最中は、シーンの描写の代わりにボードを出し（#104）、知らせはボードの手前の窓で読む（#115）。
 * ボードは、知らせを読んだところまでの様子にする（#115）：「戦闘が始まった」を読んでからボードが出て、ダメージは文のあとに出る
 */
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
      play={play}
      messages={p.messages}
      at={p.at}
      show={(m: Message) => fill(ed.edited(m.path) ?? m.text)}
      onDone={p.doneReading}
      onAt={p.onAt}
    />
  ) : null;
  const board = listening ? p.board : play.battle;
  if (board) {
    return (
      <BattleScene play={play} battle={board} target={p.target} onTarget={p.setTarget}>
        {listen}
      </BattleScene>
    );
  }
  if (play.trial && !listen) return <FateScene play={play} />;
  if (!listen) return <StoryScene play={play} fill={fill} ed={ed} />;
  return (
    <>
      <h1>{playedAt(play)}</h1>
      <FlipCutIn flips={flipsOf(play)} />
      {listen}
    </>
  );
}
