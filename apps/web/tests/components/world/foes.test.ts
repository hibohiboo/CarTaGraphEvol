import { expect, test } from 'vitest';
import { FOE_ARTS } from '../../../src/components/world/foes.ts';
import { scenarios } from '../../../src/app/data.ts';

test('シナリオの敵に書いた絵は、どれもある。使わない絵は置かない', () => {
  const used = scenarios.flatMap((s) =>
    Object.values(s.beats).flatMap((b) => (b.battle?.foes ?? []).flatMap((f) => f.art ?? [])),
  );
  expect(Object.values(FOE_ARTS)).not.toContain(undefined);
  expect([...new Set(used)].toSorted()).toEqual(Object.keys(FOE_ARTS).toSorted());
});
