import { describe, expect, test } from 'vitest';
import { kindWithMood } from '../../../src/components/kind/kinds.ts';

describe('依頼のカードの、種別と雰囲気（#187・#312）', () => {
  test('雰囲気が無ければ、種別だけになり「×」は残らない', () => {
    expect(kindWithMood({ kind: 'hunt' })).toBe('討伐');
  });
  test('雰囲気がいくつあっても、最初の1つだけを添える', () => {
    expect(kindWithMood({ kind: 'hunt', moods: ['共闘', '夜の森'] })).toBe('討伐×共闘');
  });
});
