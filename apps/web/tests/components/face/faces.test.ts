import { expect, test } from 'vitest';
import { faceArtOf, FACES } from '../../../src/components/face/faces.ts';
import { PLAIN_FACES } from '../../../src/components/face/looks.ts';

test('遊ぶ人は少年・少女に、途中で加わった大人の仲間は大人の絵にする（#405）', () => {
  const joined = { face: 'man', adventurer: {} } as const;
  expect(faceArtOf({ face: 'man' })).toBe(FACES.man);
  expect(faceArtOf(joined)).toBe(PLAIN_FACES.man);
  expect(faceArtOf({})).toBeUndefined();
});
