import { useState } from 'react';

export type PlayView = 'story' | 'road';

/** storyOnly（文を直すあいだと結末）なら、選んだ見せ方は残したまま、物語だけを見せる */
export function usePlayView({ busy, storyOnly }: { busy: boolean; storyOnly: boolean }) {
  const [picked, setView] = useState<PlayView>('story');
  if (busy && picked === 'road') setView('story');
  const view: PlayView = storyOnly ? 'story' : picked;
  return { view, setView, busy, storyOnly };
}
