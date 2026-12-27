import { useState } from 'react';

/** 遊んでいる画面の見せ方（#213）：物語を読むか、旅路ボードを眺めるか */
export type PlayView = 'story' | 'road';

/**
 * 見せ方を持つ。応えを読むあいだと、白紙のカードに書くあいだ（busy）は物語にし、終わっても物語のままにする。
 * storyOnly（文を直すあいだと結末）なら、選んだ見せ方は残したまま、物語だけを見せてタブも出さない。
 */
export function usePlayView({ busy, storyOnly }: { busy: boolean; storyOnly: boolean }) {
  const [picked, setView] = useState<PlayView>('story');
  if (busy && picked === 'road') setView('story');
  const view: PlayView = storyOnly ? 'story' : picked;
  return { view, setView, busy, storyOnly };
}
