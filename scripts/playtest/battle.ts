import { parseArgs } from 'node:util';
import { castOf } from '@cartagraph/core/campaign/campaign.ts';
import { atLevel, pickSkill, skillsOf } from '@cartagraph/core/card/growth.ts';
import type { Character } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { parseCampaigns } from '@cartagraph/schema/game/campaign.ts';
import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import { parseScenario, type Foe } from '@cartagraph/schema/game/scenario.ts';
import { readJson } from '../repo-files.ts';
import { fight, type Fought } from './fight.ts';

/**
 * 出来合いのパーティーで、戦闘を何度も試算する（#416）。選べる技は、1戦ごとに、でたらめに選ぶ。
 * 例：npm run battle -- cellar --times 2000
 * 強い敵1体と戦わせる：npm run battle -- cellar --foe HP,速さ,回避,守り,カウント,ダメージ
 */

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { times: { type: 'string', default: '1000' }, foe: { type: 'string' } },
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

const FOE = ['hp', 'speed', 'evade', 'guard', 'count', 'damage'] as const;

function foeOf(numbers: string): Foe {
  const parts = numbers.split(',').map(Number);
  if (parts.length !== FOE.length || parts.some((n) => !Number.isInteger(n) || n < 0))
    throw new Error('--foe には、6つの数をカンマで並べてください');
  if (['hp', 'speed', 'count'].some((k) => !parts[FOE.findIndex((x) => x === k)]))
    throw new Error('--foe の HP・速さ・カウントは、1以上にしてください');
  const at = (key: (typeof FOE)[number]): number => parts[FOE.indexOf(key)] ?? 0;
  return {
    id: 'boss',
    name: '強い敵',
    hp: at('hp'),
    speed: at('speed'),
    evade: at('evade'),
    guard: at('guard'),
    moves: [{ name: '攻撃', count: at('count'), damage: at('damage') }],
  };
}

/** 話の戦闘を1つだけ残し、敵を差し替える */
function against(foe: Foe): Scenario {
  for (const [id, { battle, ...beat }] of Object.entries(scenario.beats)) {
    if (!battle) continue;
    const others = Object.entries(scenario.beats).filter(([, b]) => !b.battle);
    const fought = { ...beat, battle: { ...battle, foes: [foe] } };
    return { ...scenario, beats: { ...Object.fromEntries(others), [id]: fought } };
  }
  throw new Error('戦闘のシーンがありません');
}

/** 選べる技が無くなるまで、でたらめに選ぶ */
function schooled(ch: Character): Character {
  const choices = skillsOf(book, ch)?.choices ?? [];
  const act = choices[Math.floor(Math.random() * choices.length)];
  return act ? schooled(pickSkill(book, ch, act.id)) : ch;
}

const skillsIn = (party: Character[]): string[] =>
  party.flatMap((ch) => (skillsOf(book, ch)?.set ?? []).map((a) => `${ch.name}の${a.name}`));

const mean = (list: Fought[], of: (f: Fought) => number): string =>
  (list.reduce((n, f) => n + of(f), 0) / list.length).toFixed(1);

const line = (list: Fought[]): string =>
  `カードを出した回数 ${mean(list, (f) => f.used.length)}・勝ち ${mean(list, (f) => (f.won ? 100 : 0))}%・ラウンド ${mean(list, (f) => f.rounds)}・倒れた人 ${mean(list, (f) => f.down.length)}・減ったHP ${mean(list, (f) => f.lost)}`;

function report(on: Scenario, beatId: string, level: number): string {
  const all = Array.from({ length: times }, () => {
    const party = campaign?.party.map((c) => schooled(atLevel(book, castOf(c), level))) ?? [];
    return { has: skillsIn(party), ...fight(on, beatId, book, party) };
  });
  const rows = [...new Set(all.flatMap((f) => f.has))].flatMap((skill) => {
    const list = all.filter((f) => f.has.includes(skill));
    const used = mean(list, (f) => f.used.filter((a) => a === skill).length);
    return list.length === times
      ? [`  ${skill}：使った回数 ${used}`]
      : [`  ${skill}：使った回数 ${used}・${line(list)}`];
  });
  const foeMoves = [...new Set(all.flatMap((f) => f.foeUsed))].map(
    (m) => `  敵：${m}：${mean(all, (f) => f.foeUsed.filter((x) => x === m).length)}回`,
  );
  const downs = (campaign?.party ?? []).map(
    ({ name }) => `${name} ${mean(all, (f) => (f.down.includes(name) ? 100 : 0))}%`,
  );
  return [
    `${beatId}　レベル${String(level)}`,
    `  ${line(all)}`,
    `  倒れた割合：${downs.join('・')}`,
    ...foeMoves,
    ...rows,
  ].join('\n');
}

const stage = values.foe === undefined ? scenario : against(foeOf(values.foe));
for (const [beatId, beat] of Object.entries(stage.beats)) {
  if (!beat.battle) continue;
  for (const i of (book.growth?.xp ?? []).keys()) {
    process.stdout.write(`${report(stage, beatId, i + 1)}\n`);
  }
}
