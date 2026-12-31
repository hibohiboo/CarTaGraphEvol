import { useMemo, type ComponentProps } from 'react';
import { sceneLogOf } from '@cartagraph/core/game/footprint/log.ts';
import { showsSituation } from '@cartagraph/core/game/footprint/messages.ts';
import { placeOf } from '@cartagraph/core/game/party/split.ts';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import { Talk } from '../../../components/talk/Talk.tsx';
import { linesWith } from '../view/lines.ts';
import { useOpenAtBottom } from '../view/useOpenAtBottom.ts';
import { SceneTitle } from './SceneTitle.tsx';
import type { EditScene } from './EditScene.tsx';

export function StoryScene({ play, fill, ed }: ComponentProps<typeof EditScene>) {
  // 初めて読む描写は上から、もう読んだやりとりは下から見せる
  useOpenAtBottom(showsSituation(play));
  const lines = useMemo(() => sceneLogOf(play), [play]);
  return (
    <>
      <SceneTitle title={currentBeat(play).title} place={placeOf(play)} />
      <Talk lines={linesWith(lines, fill, ed)} party={play.party.map((m) => m.character)} />
    </>
  );
}
