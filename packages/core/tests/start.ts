import type { Stats } from '../src/card/character.ts';
import type { Character } from '../src/card/types.ts';
import { startPlay } from '../src/game/progress/start.ts';
import type { Play } from '../src/game/play.ts';
import type { Scenario } from '../src/scenario/types.ts';

const PLAIN: Stats = { abilities: {}, hp: 3, mp: 0, speed: 6 };

/** 能力値や HP を決めて、1人で始める */
export const startAs = (
  scenario: Scenario,
  character: Character,
  stats: Partial<Stats> = {},
): Play => {
  const all = { ...PLAIN, ...stats };
  return startPlay(scenario, [
    { character, stats: all, hp: all.hp, mp: all.mp, gear: [], cards: [] },
  ]);
};
