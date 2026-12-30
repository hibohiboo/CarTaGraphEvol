import { useEffect } from 'react';

/** 古いものから下へ並ぶ画面を、いちばん新しい所から見せる */
export function useOpenAtBottom(on = true) {
  useEffect(() => {
    if (!on) return undefined;
    window.scrollTo(0, document.documentElement.scrollHeight);
    return () => {
      window.scrollTo(0, 0);
    };
  }, [on]);
}
