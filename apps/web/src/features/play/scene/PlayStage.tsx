import type { Message } from '@cartagraph/core/game/messages.ts';
import { BattleScene } from '../battle/BattleScene.tsx';
import type { TextEdits } from '../edit/useTextEdits.ts';
import type { usePlay } from '../usePlay.ts';
import { EditScene } from './EditScene.tsx';
import { ListenScene } from './ListenScene.tsx';
import { StoryScene } from './StoryScene.tsx';

/**
 * 物語の舞台：文を直す・知らせを読む・場面を見る、のどれかを出す。
 * 戦闘の最中は、場面の文の代わりに盤を出し（#104）、知らせは盤の手前の窓で読む（#115）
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
      readKey={p.readKey}
      show={(m: Message) => fill(ed.edited(m.path) ?? m.text)}
      onDone={p.doneReading}
    />
  ) : null;
  if (play.battle) {
    return (
      <BattleScene play={play} target={p.target} onTarget={p.setTarget} onReread={p.read}>
        {listen}
      </BattleScene>
    );
  }
  return listen ?? <StoryScene play={play} fill={fill} ed={ed} onReread={p.read} />;
}
