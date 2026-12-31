import { expect, test } from 'vitest';
import { faceArtOf, faceArtsOf, FACES, facesIn } from '../../../src/components/face/faces.ts';
import { PLAIN_FACES } from '../../../src/components/face/looks.ts';

const adventurer = { origin: '', hp: 1, mp: 0, speed: 1, acts: ['打つ'], cards: [] };

const labels = (name: string) =>
  facesIn(faceArtsOf({ name, text: '', adventurer })).map((f) => f.label);

test('自分の絵がある人は、それをいちばん先に選べる（#414）', () => {
  expect(labels('ガレス')).toEqual(['ガレス', '男', '女']);
  expect(labels('バルド')).toEqual(['男', '女']);
});

test('遊ぶ人は少年・少女に、途中で加わった大人の仲間は大人の絵にする（#405）', () => {
  const one = { name: 'カイ', text: '', face: 'man' } as const;
  const joined = { ...one, from: '', adventurer };
  expect(faceArtOf(one)).toBe(FACES.man);
  expect(faceArtOf(joined)).toBe(PLAIN_FACES.man);
  expect(faceArtOf({ name: 'リオ', text: '' })).toBeUndefined();
});
