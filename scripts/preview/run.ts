/** 使い方：tsx scripts/preview/run.ts <プレビューの URL> <コミット>。PR に書くコメントを出す */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { readJson, root } from '../repo-files.ts';
import { previewNote } from './note.ts';

const DIR = 'scenarios';
const [url = '', sha = ''] = process.argv.slice(2);
const scenarios = readdirSync(join(root, DIR))
  .filter((f) => f.endsWith('.json'))
  .map((f) => parseScenario(readJson(`${DIR}/${f}`), f));
process.stdout.write(previewNote(scenarios, url, sha));
