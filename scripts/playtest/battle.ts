import { parseArgs } from 'node:util';
import { castOf } from '@cartagraph/core/campaign/campaign.ts';
import { atLevel, pickSkill, skillsOf } from '@cartagraph/core/card/growth.ts';
import type { Act, Character } from '@cartagraph/core/card/types.ts';
import { parseCampaigns } from '@cartagraph/schema/game/campaign.ts';
import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { readJson } from '../repo-files.ts';
import { fight, type Fought } from './fight.ts';

/** 出来合いのパーティーで、戦闘を何度も試算する（#416）。例：npm run battle -- cellar --times 2000 */

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { times: { type: 'string', default: '1000' } },
});
const times = Number(values.times);
if (!Number.isInteger(times) || times < 1)
  throw new Error('--times には、1以上の数を書いてください');
const book = parseCharacterBook(readJson('data/character.json'));
const story = positionals[0] ?? 'cellar';
const scenario = parseScenario(readJson(`scenarios/${story}.json`));
const campaign = parseCampaigns(readJson('data/campaigns.json')).find(
  (c) => c.id === scenario.campaign,
);
if (!campaign) throw new Error(`「${scenario.title}」は、出来合いのパーティーの話ではありません`);

/** 選べる技があれば、選び方ごとに分ける */
function waysOf(level: number): { name: string; party: Character[] }[] {
  const party = campaign?.party.map((c) => atLevel(book, castOf(c), level)) ?? [];
  const at = party.findIndex((ch) => (skillsOf(book, ch)?.choices.length ?? 0) > 0);
  const who = party[at];
  if (!who) return [{ name: '', party }];
  return (skillsOf(book, who)?.choices ?? []).map((a: Act) => ({
    name: `・${who.name}は${a.name}`,
    party: party.map((ch, i) => (i === at ? pickSkill(book, ch, a.id) : ch)),
  }));
}

const mean = (list: Fought[], of: (f: Fought) => number): string =>
  (list.reduce((n, f) => n + of(f), 0) / list.length).toFixed(1);

function report(beatId: string, name: string, party: Character[]): string {
  const all = Array.from({ length: times }, () => fight(scenario, beatId, book, party));
  const won = all.filter((f) => f.won).length / times;
  const used = new Map<string, number>();
  for (const f of all) for (const a of f.used) used.set(a, (used.get(a) ?? 0) + 1);
  return [
    `${beatId}　${name}`,
    `  勝ち ${(won * 100).toFixed(1)}%・ラウンド ${mean(all, (f) => f.rounds)}・倒れた人 ${mean(all, (f) => f.down)}・減ったHP（差し引き） ${mean(all, (f) => f.lost)}`,
    `  1戦あたりの回数：${[...used].map(([a, n]) => `${a} ${(n / times).toFixed(1)}`).join('・')}`,
  ].join('\n');
}

const levels = book.growth?.xp.map((_, i) => i + 1) ?? [];
for (const [beatId, beat] of Object.entries(scenario.beats)) {
  if (!beat.battle) continue;
  for (const level of levels) {
    for (const { name, party } of waysOf(level)) {
      process.stdout.write(`${report(beatId, `レベル${String(level)}${name}`, party)}\n`);
    }
  }
}
