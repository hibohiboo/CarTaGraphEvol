import { entered } from '@cartagraph/core/game/messages.ts';
import type { ComponentProps } from 'react';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import type { EditScene } from './EditScene.tsx';
import { SceneText } from './SceneText.tsx';

/**
 * 読み終えたあとのシーン。入ったばかりのシーンは説明（と受け取ったカード）を、とどまったあとは、状況を出す（#50）
 */
export function StoryScene({ play, fill, ed }: ComponentProps<typeof EditScene>) {
  const beat = currentBeat(play);
  const base = ['beats', play.beatId];
  const dealt = beat.deal ?? [];
  return (
    <>
      <h1>{beat.title}</h1>
      {entered(play) || !beat.situation ? (
        <>
          <div className="text">
            <SceneText base={[...base, 'text']} lines={beat.text} fill={fill} ed={ed} />
          </div>
          {dealt.length > 0 ? (
            <p className="dealt">
              受け取ったカード：{dealt.map((d) => `「${d.card.name}」（${d.group}）`).join('・')}
            </p>
          ) : null}
        </>
      ) : (
        <div className="situation">
          <SceneText base={[...base, 'situation']} lines={beat.situation} fill={fill} ed={ed} />
        </div>
      )}
    </>
  );
}
