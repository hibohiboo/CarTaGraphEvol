import { useMemo, type ComponentProps } from 'react';
import { sceneLogOf } from '@cartagraph/core/game/footprint/log.ts';
import { showsSituation } from '@cartagraph/core/game/footprint/messages.ts';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import { Talk } from '../../../components/talk/Talk.tsx';
import { linesWith } from '../view/lines.ts';
import { useOpenAtBottom } from '../view/useOpenAtBottom.ts';
import type { EditScene } from './EditScene.tsx';

export function StoryScene({ play, fill, ed }: ComponentProps<typeof EditScene>) {
  // 初めて読む描写は上から、もう読んだやりとりは下から見せる
  useOpenAtBottom(showsSituation(play));
  const lines = useMemo(() => sceneLogOf(play), [play]);
  return (
    <>
      <h1>{currentBeat(play).title}</h1>
      <Talk lines={linesWith(lines, fill, ed)} party={play.party.map((m) => m.character)} />
    </>
  );
}
