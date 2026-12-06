import bookJson from '../data/character.json';
import comingJson from '../data/scenarios.json';
import examJson from '../scenarios/exam.json';
import type { CharacterBook } from './card/types.ts';
import { parseCharacterBook, parseScenario } from './scenario/parse.ts';
import type { Scenario } from './scenario/types.ts';

export const book: CharacterBook = parseCharacterBook(bookJson);

/** 遊べるシナリオ */
export const scenarios: Scenario[] = [parseScenario(examJson)];

/** 準備中のシナリオ（題と、ひとこと） */
export const coming: { title: string; summary: string }[] = comingJson.coming;
