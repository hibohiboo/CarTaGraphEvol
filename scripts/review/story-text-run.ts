/** 使い方：npm run --silent story -- <シナリオの名前…>。前の話から順に並べる */
import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { readJson } from '../repo-files.ts';
import { storyText } from './story-text.ts';

const BOOK = 'data/character.json';
const book = parseCharacterBook(readJson(BOOK), BOOK);
const ids = process.argv.slice(2);
if (ids.length === 0) {
  process.stderr.write('使い方：npm run --silent story -- barn rain\n');
  process.exitCode = 1;
}
for (const id of ids) {
  const path = `scenarios/${id}.json`;
  process.stdout.write(`${storyText(parseScenario(readJson(path), path), book)}\n`);
}
