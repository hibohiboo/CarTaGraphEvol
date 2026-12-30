import { DEALT_LABEL } from '@cartagraph/core/scenario/dealt.ts';
import { hasEnteredScene, showsSituation } from '@cartagraph/core/game/footprint/messages.ts';
import type { ComponentProps } from 'react';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import type { EditScene } from './EditScene.tsx';
import { SceneText } from './SceneText.tsx';

export function StoryScene({ play, fill, ed }: ComponentProps<typeof EditScene>) {
  const beat = currentBeat(play);
  const key = showsSituation(play) ? 'situation' : 'text';
  const dealt = hasEnteredScene(play) ? (beat.deal ?? []) : [];
  return (
    <>
      <h1>{beat.title}</h1>
      <div className={key}>
        <SceneText base={['beats', play.beatId, key]} lines={beat[key] ?? []} fill={fill} ed={ed} />
      </div>
      {dealt.length > 0 ? (
        <p className="dealt">
          {DEALT_LABEL}：{dealt.map((d) => `「${d.card.name}」（${d.group}）`).join('・')}
        </p>
      ) : null}
    </>
  );
}
