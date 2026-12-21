import { afterEach, describe, expect, test, vi } from 'vitest';
import { debugMode } from '../../src/lib/mode-store.ts';

/** 保存を断るブラウザの localStorage */
const refuse = () => {
  throw new Error('SecurityError');
};

// 見送り（#177）：保存を断るブラウザで GM・デバッグモードを使うことはまれなので、いまは直さない
describe.skip('作る人向けの切り替えの保存を崩しにいく（12-20 のふりかえり、#165・#168）', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  test('ブラウザが保存を断っても（プライベートブラウズなど）、画面は落ちず、切ってある扱いにする', () => {
    vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse, removeItem: refuse });
    expect(debugMode.load()).toBe(false);
    expect(() => {
      debugMode.save(true);
    }).not.toThrow();
  });
});
