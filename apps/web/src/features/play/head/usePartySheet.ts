import { useState } from 'react';

/** シナリオの途中の、パーティーの顔ぶれと冒険者証の開け閉め（#74・#197） */
export function usePartySheet() {
  // 顔ぶれを開いているか。冒険者証を見て戻ったときは、開いたままにする
  const [open, setOpen] = useState(false);
  // 冒険者証を見ている人（パーティーの何番目か）。見ていなければ undefined
  const [at, setAt] = useState<number>();
  return {
    open,
    at,
    toggle: () => {
      setOpen(!open);
    },
    /** at 番目の冒険者証を見る */
    look: (who: number) => {
      setAt(who);
      window.scrollTo(0, 0);
    },
    /** 冒険者証から、手札に戻る */
    back: () => {
      setAt(undefined);
    },
    /** 顔ぶれも冒険者証も閉じる */
    close: () => {
      setAt(undefined);
      setOpen(false);
    },
  };
}

export type PartySheet = ReturnType<typeof usePartySheet>;
