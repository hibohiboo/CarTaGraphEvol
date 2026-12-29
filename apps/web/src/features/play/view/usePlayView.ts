import { useState } from 'react';

export type PlayView = 'story' | 'road' | 'log';

/** 結末の画面には、旅路ボードが初めからある */
function viewsOf(editing: boolean, ended: boolean): PlayView[] {
  if (editing) return ['story'];
  return ended ? ['story', 'log'] : ['story', 'road', 'log'];
}

/** いまは見られない見せ方を選んでいたら、選んだことは残したまま、物語を見せる */
export function usePlayView({
  busy,
  editing,
  ended,
}: {
  busy: boolean;
  editing: boolean;
  ended: boolean;
}) {
  const [picked, setView] = useState<PlayView>('story');
  if (busy && picked !== 'story') setView('story');
  const views = viewsOf(editing, ended);
  const view = views.includes(picked) ? picked : 'story';
  return { view, setView, busy, views };
}
