import { describe, expect, test } from 'vitest';
import { scenarios } from '../../../src/app/data.ts';
import { own } from '../../../src/components/credit/credit.ts';
import { BEAT_ARTS, SCENE_ARTS, sceneArtOf } from '../../../src/components/scene/arts.ts';

describe('シーンのカードの絵（#237）', () => {
  test('シーンごとの絵があればそれを、無ければ種別の絵を出す', () => {
    const yard = { label: '竜のすみか', icon: 'yard.png', credit: own('庭') };
    const arts = { 'barn/yard': yard };
    expect(sceneArtOf('barn/yard', 'obstacle', arts)).toBe(yard);
    expect(sceneArtOf('barn/desk', 'talk', arts)).toBe(SCENE_ARTS.talk);
    expect(sceneArtOf('barn/desk', undefined, arts)).toBeUndefined();
  });
  test('シーンごとの絵は、いまあるシーンにだけ付いている', () => {
    const keys = scenarios.flatMap((s) => Object.keys(s.beats).map((id) => `${s.id}/${id}`));
    expect(Object.keys(BEAT_ARTS).filter((k) => !keys.includes(k))).toEqual([]);
  });
});
