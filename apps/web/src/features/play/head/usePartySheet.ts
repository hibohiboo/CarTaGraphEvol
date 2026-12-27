import { useState } from 'react';

export function usePartySheet() {
  // 冒険者証を見て戻ったときは、開いたままにする
  const [open, setOpen] = useState(false);
  // 冒険者証を見ている人の、パーティーの位置
  const [at, setAt] = useState<number>();
  return {
    open,
    at,
    toggle: () => {
      setOpen(!open);
    },
    look: (who: number) => {
      setAt(who);
      window.scrollTo(0, 0);
    },
    back: () => {
      setAt(undefined);
    },
    close: () => {
      setAt(undefined);
      setOpen(false);
    },
  };
}

export type PartySheet = ReturnType<typeof usePartySheet>;
