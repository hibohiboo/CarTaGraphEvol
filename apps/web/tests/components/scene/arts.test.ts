import { describe, expect, test } from 'vitest';
import { scenarios } from '../../../src/app/data.ts';
import { own } from '../../../src/components/credit/credit.ts';
import { BEAT_ARTS, SCENE_ARTS, sceneArtOf } from '../../../src/components/scene/arts.ts';

describe('場面の札の絵（#237）', () => {
  test('場面ごとの絵があればそれを、無ければ種別の絵を出す', () => {
    const yard = { label: '竜のすみか', icon: 'yard.png', credit: own('庭') };
    const arts = { 'barn/yard': yard };
    expect(sceneArtOf('barn/yard', 'obstacle', arts)).toBe(yard);
    expect(sceneArtOf('barn/desk', 'talk', arts)).toBe(SCENE_ARTS.talk);
    expect(sceneArtOf('barn/desk', undefined, arts)).toBeUndefined();
  });
  test('場面ごとの絵は、いまある場面にだけ付いている', () => {
    const keys = scenarios.flatMap((s) => Object.keys(s.beats).map((id) => `${s.id}/${id}`));
    expect(Object.keys(BEAT_ARTS).filter((k) => !keys.includes(k))).toEqual([]);
  });
});
