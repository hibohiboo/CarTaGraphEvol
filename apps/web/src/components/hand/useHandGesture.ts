import { useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import type { HandItem } from './hand.tsx';
import { isSwipeUp, liftOf } from './swipe.ts';

interface Drag {
  key: string;
  id: number;
  x: number;
  y: number;
  lift: number;
}

type Ev = PointerEvent<HTMLDivElement>;

/**
 * 手札のカードを指でつまみ、上へはじいて出す（#11）。はじき具合の判定は swipe.ts。
 * はじいた後に続けて届くクリックで、カードを選び直さないようにもする。
 */
export function useHandGesture(onSwipe: (it: HandItem) => void) {
  const [drag, setDrag] = useState<Drag>();
  const swiped = useRef(false);

  const end = (it: HandItem, e: Ev, cancel: boolean) => {
    if (drag?.id !== e.pointerId) return;
    setDrag(undefined);
    if (!cancel && isSwipeUp(e.clientX - drag.x, e.clientY - drag.y)) {
      swiped.current = true;
      onSwipe(it);
    }
  };

  return {
    /** k のカードの浮き具合（上へはじいている途中なら負の数） */
    liftAt: (k: string): number => (drag?.key === k ? drag.lift : 0),
    /** カードの枠に付けるハンドラ */
    handlers: (it: HandItem, k: string) => ({
      onPointerDown: (e: Ev) => {
        swiped.current = false;
        setDrag({ key: k, id: e.pointerId, x: e.clientX, y: e.clientY, lift: 0 });
      },
      onPointerMove: (e: Ev) => {
        if (drag?.id !== e.pointerId) return;
        const lift = liftOf(e.clientX - drag.x, e.clientY - drag.y);
        // 上へ動かし始めたら、指がカードの外へ出ても追えるようにつかむ
        if (lift < -8 && !e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        setDrag({ ...drag, lift });
      },
      onPointerUp: (e: Ev) => {
        end(it, e, false);
      },
      onPointerCancel: (e: Ev) => {
        end(it, e, true);
      },
      onClickCapture: (e: MouseEvent<HTMLDivElement>) => {
        if (!swiped.current) return;
        swiped.current = false;
        e.stopPropagation();
      },
    }),
  };
}
