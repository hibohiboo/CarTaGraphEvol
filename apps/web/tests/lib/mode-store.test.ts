import { describe, expect, test, vi } from 'vitest';
import { debugMode, gmMode, subscribeModes } from '../../src/lib/mode-store.ts';
import { fakeStorage } from './fake-storage.ts';

describe('作る人向けの切り替えの保存（#165・#168）', () => {
  fakeStorage();
  test('はじめは切ってあり、入れると残り、切ると消える。デバッグと GM は別々', () => {
    expect(debugMode.load()).toBe(false);
    debugMode.save(true);
    expect(debugMode.load()).toBe(true);
    expect(gmMode.load()).toBe(false);
    debugMode.save(false);
    expect(debugMode.load()).toBe(false);
  });
  test('切り替えると、見張っている画面に知らせる。見張るのをやめたら知らせない', () => {
    const heard = vi.fn();
    const stop = subscribeModes(heard);
    gmMode.save(true);
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
    gmMode.save(false);
    expect(heard).toHaveBeenCalledTimes(1);
  });
});
