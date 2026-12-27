/**
 * 手札のカードを上へはじいて出す（#11）。指で上へ、この距離より大きく動かしたら出す。
 * 横に送る動きと分けるため、上へ動いた量が横の量の倍を超えるときだけ、はじいたとみなす。
 */
export const SWIPE_DISTANCE = 48;

/** 指を置いた所から、上へはじいたか（dx・dy は画面の向き。上は dy が負） */
export const isSwipeUp = (dx: number, dy: number): boolean =>
  dy <= -SWIPE_DISTANCE && -dy > Math.abs(dx) * 2;

/** 動かしている間にカードを浮かせる量。下や横へは浮かせない */
export const liftOf = (dx: number, dy: number): number => (dy < 0 && -dy > Math.abs(dx) ? dy : 0);
