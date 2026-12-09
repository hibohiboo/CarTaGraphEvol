/**
 * data/character.json と scenarios/ のシナリオをすべて検査する（CI でも流す）。
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkBook, checkScenario, type Problem } from '@cartagraph/core/scenario/check.ts';
import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';

const root = join(import.meta.dirname, '..');
const read = (path: string): unknown => JSON.parse(readFileSync(join(root, path), 'utf8'));

const lines = (file: string, problems: Problem[]): string[] =>
  problems.map((p) => `${file}: [${p.rule}] ${p.message}`);

const book = parseCharacterBook(read('data/character.json'), 'data/character.json');
const scenarios = readdirSync(join(root, 'scenarios'))
  .filter((f) => f.endsWith('.json'))
  .map((f) => `scenarios/${f}`);
const found = [
  ...lines('data/character.json', checkBook(book)),
  ...scenarios.flatMap((path) => lines(path, checkScenario(parseScenario(read(path), path), book))),
];

if (found.length > 0) {
  for (const line of found) process.stderr.write(`${line}\n`);
  process.stderr.write(`シナリオの問題：${String(found.length)} 件\n`);
  process.exit(1);
}
process.stdout.write('シナリオの検査：問題なし\n');
