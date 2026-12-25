import { describe, expect, test } from 'vitest';
import worldJson from '../../../../../data/world.json';
import { own } from '../../../src/components/credit/credit.ts';
import { artOf, CARD_ARTS, WORLD_ARTS } from '../../../src/components/world/arts.ts';

describe('世界の札の絵（#231）', () => {
  test('札ごとの絵があればそれを、無ければ種類の絵を出す', () => {
    const nel = { label: 'ネル', icon: 'nel.png', credit: own('ネル') };
    expect(artOf({ id: 'nel', kind: 'person' }, { nel })).toBe(nel);
    expect(artOf({ id: 'toto', kind: 'person' }, { nel })).toBe(WORLD_ARTS.person);
    expect(artOf({ id: 'yard', kind: 'place' }, { nel })).toBe(WORLD_ARTS.place);
  });
  test('札ごとの絵は、いまある札にだけ付いている', () => {
    const ids = worldJson.cards.map((c) => c.id);
    expect(Object.keys(CARD_ARTS).filter((id) => !ids.includes(id))).toEqual([]);
  });
});
