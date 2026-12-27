/** 横に送る動きと分けるため、上へ動いた量が横の量の倍を超えるときだけ、はじいたとみなす */
export const SWIPE_DISTANCE = 48;

/** dx・dy は画面の向き。上は dy が負 */
export const isSwipeUp = (dx: number, dy: number): boolean =>
  dy <= -SWIPE_DISTANCE && -dy > Math.abs(dx) * 2;

export const liftOf = (dx: number, dy: number): number => (dy < 0 && -dy > Math.abs(dx) ? dy : 0);
