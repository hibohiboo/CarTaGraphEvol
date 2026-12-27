import { isSwipeUp, liftOf, SWIPE_DISTANCE } from '../../../src/components/hand/swipe.ts';

// カードを上へはじいて出す（#11）。横に送る動きでは出さない
describe('上へはじく', () => {
  it('まっすぐ上へ十分に動かせば出す', () => {
    expect(isSwipeUp(0, -SWIPE_DISTANCE)).toBe(true);
    expect(isSwipeUp(10, -80)).toBe(true);
  });
  it('短い・下へ・斜めに横寄りなら出さない', () => {
    expect(isSwipeUp(0, -SWIPE_DISTANCE + 1)).toBe(false);
    expect(isSwipeUp(0, 80)).toBe(false);
    expect(isSwipeUp(60, -80)).toBe(false);
  });
  it('上へ動かしている間だけ浮かせる', () => {
    expect(liftOf(0, -20)).toBe(-20);
    expect(liftOf(30, -20)).toBe(0);
    expect(liftOf(0, 20)).toBe(0);
  });
});
