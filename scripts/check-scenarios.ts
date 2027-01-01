import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { checkCampaigns } from '@cartagraph/core/campaign/check.ts';
import {
  checkBook,
  checkScenario,
  checkStories,
  type Problem,
} from '@cartagraph/core/scenario/check.ts';
import { parseCampaigns } from '@cartagraph/schema/game/campaign.ts';
import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { checkWorld } from '@cartagraph/core/world/check.ts';
import { worldCampaigns } from '@cartagraph/core/world/campaign.ts';
import { parseWorld } from '@cartagraph/schema/game/world.ts';
import { readJson, root } from './repo-files.ts';

const lines = (file: string, problems: Problem[]): string[] =>
  problems.map((p) => `${file}: [${p.rule}] ${p.message}`);

const BOOK = 'data/character.json';
const book = parseCharacterBook(readJson(BOOK), BOOK);
const scenarios = readdirSync(join(root, 'scenarios'))
  .filter((f) => f.endsWith('.json'))
  .map((f) => `scenarios/${f}`);
const parsed = scenarios.map((path) => ({ path, scenario: parseScenario(readJson(path), path) }));
const WORLD = 'data/world.json';
const world = parseWorld(readJson(WORLD), WORLD);
const CAMPAIGNS = 'data/campaigns.json';
const campaigns = parseCampaigns(readJson(CAMPAIGNS), CAMPAIGNS);
const found = [
  ...lines(BOOK, checkBook(book)),
  ...parsed.flatMap(({ path, scenario }) => lines(path, checkScenario(scenario, book))),
  ...lines('scenarios', checkStories(parsed.map((p) => p.scenario))),
  ...lines(
    WORLD,
    checkWorld(
      world,
      parsed.map((p) => p.scenario),
      worldCampaigns(campaigns),
    ),
  ),
  ...lines(
    CAMPAIGNS,
    checkCampaigns({ campaigns, scenarios: parsed.map((p) => p.scenario), book }),
  ),
];

if (found.length > 0) {
  for (const line of found) process.stderr.write(`${line}\n`);
  process.stderr.write(`シナリオの問題：${String(found.length)} 件\n`);
  process.exit(1);
}
process.stdout.write('シナリオの検査：問題なし\n');
