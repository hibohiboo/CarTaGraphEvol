/**
 * data/character.json と scenarios/ のシナリオをすべて検査する（CI でも流す）。
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkBook, checkScenario, type Problem } from '@cartagraph/core/scenario/check.ts';
import { parseCharacterBook } from '@cartagraph/core/card/parse.ts';
import { parseScenario } from '@cartagraph/core/scenario/parse.ts';

const root = join(import.meta.dirname, '..');
const read = (path: string): unknown => JSON.parse(readFileSync(join(root, path), 'utf8'));

let failed = 0;
const report = (file: string, problems: Problem[]) => {
  for (const p of problems) process.stderr.write(`${file}: [${p.rule}] ${p.message}\n`);
  failed += problems.length;
};

const book = parseCharacterBook(read('data/character.json'), 'data/character.json');
report('data/character.json', checkBook(book));
for (const file of readdirSync(join(root, 'scenarios')).filter((f) => f.endsWith('.json'))) {
  const path = `scenarios/${file}`;
  report(path, checkScenario(parseScenario(read(path), path), book));
}

if (failed > 0) {
  process.stderr.write(`シナリオの問題：${String(failed)} 件\n`);
  process.exit(1);
}
process.stdout.write('シナリオの検査：問題なし\n');
