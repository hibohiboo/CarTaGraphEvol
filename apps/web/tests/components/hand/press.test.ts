import { describe, expect, it } from 'vitest';
import { PRESS_GUARD_MS, pressAction } from '../../../src/components/hand/press.ts';

describe('札を押したときにすること（#129）', () => {
  it('選んでいない札を押すと、選ぶ', () => {
    expect(pressAction(false, 0)).toBe('select');
  });
  it('選んだ札をもう一度押すと、引っ込めずに出す', () => {
    expect(pressAction(true, PRESS_GUARD_MS)).toBe('play');
  });
  it('選んだ直後の素早い2度押しでは、出さない', () => {
    expect(pressAction(true, PRESS_GUARD_MS - 1)).toBe('none');
  });
});
