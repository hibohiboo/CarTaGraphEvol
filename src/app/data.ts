import bookJson from '../../data/character.json';
import comingJson from '../../data/scenarios.json';
import caveJson from '../../scenarios/cave.json';
import examJson from '../../scenarios/exam.json';
import villageJson from '../../scenarios/village.json';
import { parseCharacterBook } from '../domain/card/parse.ts';
import type { CharacterBook } from '../domain/card/types.ts';
import { parseScenario } from '../domain/scenario/parse.ts';
import type { ComingScenario, Scenario } from '../domain/scenario/types.ts';

/** JSON を読むのは app だけ。機能（features）には props で渡す */
export const book: CharacterBook = parseCharacterBook(bookJson);

/** 遊べるシナリオ */
export const scenarios: Scenario[] = [
  parseScenario(examJson),
  parseScenario(caveJson),
  parseScenario(villageJson),
];

export const coming: ComingScenario[] = comingJson.coming;
