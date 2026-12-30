import { useState } from 'react';

/** at は、冒険者証を見ている人の、パーティーの位置 */
export function usePartySheet() {
  const [at, setAt] = useState<number>();
  return {
    at,
    look: (who: number) => {
      setAt(who);
      window.scrollTo(0, 0);
    },
    close: () => {
      setAt(undefined);
    },
  };
}

export type PartySheet = ReturnType<typeof usePartySheet>;
