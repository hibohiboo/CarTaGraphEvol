import { describe, expect, it } from 'vitest';
import { checkScenario } from '../../src/scenario/check.ts';
import type { Scenario } from '../../src/scenario/types.ts';
import { book, ending, scenario } from '@cartagraph/schema/tests/fixtures.ts';

const adventurer = { hp: 3, mp: 0, speed: 6, cards: ['push', 'talk'], acts: ['hit'] };

describe('酒場に登録する仲間の検査（#151）', () => {
  it('どこでも配られない仲間を join に書くと、検査が見つける（登録されることがない）', () => {
    const s = scenario();
    const never: Scenario = {
      ...s,
      companions: { mina: { name: 'ミナ', text: '', adventurer } },
      beats: { ...s.beats, b: { ...ending(), join: ['mina'] } },
    };
    expect(checkScenario(never, book).map((p) => p.rule)).not.toEqual([]);
  });
});
