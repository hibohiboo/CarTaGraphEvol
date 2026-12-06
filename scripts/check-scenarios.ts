/**
 * scenarios/ のシナリオをすべて検査する（CI でも流す）。
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkScenario } from '../src/scenario/check.ts';
import type { Scenario } from '../src/scenario/types.ts';

const dir = join(import.meta.dirname, '..', 'scenarios');
let failed = 0;
for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  const scenario = JSON.parse(readFileSync(join(dir, file), 'utf8')) as Scenario;
  const problems = checkScenario(scenario);
  for (const p of problems) process.stderr.write(`${file}: [${p.rule}] ${p.message}\n`);
  failed += problems.length;
}
if (failed > 0) {
  process.stderr.write(`シナリオの問題：${String(failed)} 件\n`);
  process.exit(1);
}
process.stdout.write('シナリオの検査：問題なし\n');
