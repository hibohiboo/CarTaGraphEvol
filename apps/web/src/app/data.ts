import bookJson from '../../../../data/character.json';
import comingJson from '../../../../data/scenarios.json';
import caveJson from '../../../../scenarios/cave.json';
import escortJson from '../../../../scenarios/escort.json';
import examJson from '../../../../scenarios/exam.json';
import villageJson from '../../../../scenarios/village.json';
import wolvesJson from '../../../../scenarios/wolves.json';
import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { parseComing, parseScenario } from '@cartagraph/schema/game/scenario.ts';
import type { ComingScenario, Scenario } from '@cartagraph/core/scenario/types.ts';

/** JSON を読むのは app だけ。機能（features）には props で渡す */
export const book: CharacterBook = parseCharacterBook(bookJson);

/** 遊べるシナリオ */
export const scenarios: Scenario[] = [
  parseScenario(examJson),
  parseScenario(caveJson),
  parseScenario(villageJson),
  parseScenario(wolvesJson),
  parseScenario(escortJson),
];

export const coming: ComingScenario[] = parseComing(comingJson, 'data/scenarios.json');
