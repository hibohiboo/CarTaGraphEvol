import { describe, expect, test } from 'vitest';
import { isNearFull, shareText, sizeText } from '../../src/lib/storage-use.ts';

describe('保存できる量（#205）', () => {
  test('7割から、残りが少ないとみる。調べられなければ、知らせない', () => {
    expect(isNearFull({ usage: 69, quota: 100 })).toBe(false);
    expect(isNearFull({ usage: 70, quota: 100 })).toBe(true);
    expect(isNearFull(undefined)).toBe(false);
  });
  test('量と割合を、読みやすい形にする', () => {
    expect([10_737_418_240, 1_234_567, 300].map(sizeText)).toEqual(['10.7GB', '1.2MB', '1MB未満']);
    expect(shareText({ usage: 1, quota: 1000 })).toBe('1%未満');
    expect(shareText({ usage: 725, quota: 1000 })).toBe('72%');
  });
});
