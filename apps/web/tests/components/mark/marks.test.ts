import { describe, expect, it } from 'vitest';
import { isSymbol } from '../../../src/components/mark/marks.ts';

describe('登録しなくても付けられる感情マーク（#401）', () => {
  it.each(['♪', '……', '！？', '💢', '❤️', '👍🏽', '🙇🏻‍♀️', '👨‍👩‍👧', '1️⃣', 'ℹ️', '🇯🇵'])(
    '%s は出す',
    (mark) => {
      expect(isSymbol(mark)).toBe(true);
    },
  );
  it.each(['びっくし', '汗汗', '1', '　', ' ', '\u200B', '♪　', '♪♪♪'])(
    '「%s」は出さない',
    (mark) => {
      expect(isSymbol(mark)).toBe(false);
    },
  );
});
