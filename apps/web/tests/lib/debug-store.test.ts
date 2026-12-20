import { describe, expect, test } from 'vitest';
import { loadDebug, saveDebug } from '../../src/lib/debug-store.ts';
import { fakeStorage } from './fake-storage.ts';

describe('デバッグモードの保存（#165）', () => {
  fakeStorage();
  test('はじめは切ってあり、入れると残り、切ると消える', () => {
    expect(loadDebug()).toBe(false);
    saveDebug(true);
    expect(loadDebug()).toBe(true);
    saveDebug(false);
    expect(loadDebug()).toBe(false);
  });
});
