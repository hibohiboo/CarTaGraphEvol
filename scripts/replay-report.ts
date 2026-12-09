/**
 * 気づき（#58）の Issue の本文から、送ったときの場面を作り直して見せる。
 * 使い方：gh api repos/<owner>/<repo>/issues/<番号> --jq .body | npx tsx scripts/replay-report.ts
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { handOf } from '@cartagraph/core/card/character.ts';
import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import { entered } from '@cartagraph/core/game/messages.ts';
import { answers, currentBeat, isOpen, havingOf } from '@cartagraph/core/game/play.ts';
import { replay, reportJson } from '@cartagraph/core/report/report.ts';
import { parseReportState } from '@cartagraph/schema/game/report.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';

const root = join(import.meta.dirname, '..');
const read = (path: string): unknown => JSON.parse(readFileSync(join(root, path), 'utf8'));

const raw = reportJson(readFileSync(0, 'utf8'));
const state = raw === undefined ? undefined : parseReportState(raw);
if (!state) {
  process.stderr.write('本文に cartagraph-report がありません\n');
  process.exit(1);
}
const book = parseCharacterBook(read('data/character.json'));
const scenario = parseScenario(read(`scenarios/${state.scenario}.json`));
const play = replay(scenario, book, state);
const mark = (card: Card, group: string, held: boolean): string => {
  const why = play.tried.includes(card.id)
    ? '・もう出した'
    : answers(currentBeat(play), card, held)
      ? ''
      : '・この場面では出せない';
  return `  ${card.name}（${group}）${why}`;
};
const beat = currentBeat(play);
const out = [
  `シナリオ：${scenario.title}（${scenario.id}）`,
  `場面：${beat.title}（${play.beatId}）${entered(play) ? '・入ったところ' : '・とどまっている'}`,
  ...(play.last
    ? [`直前の札：${play.last.card.name}`, ...play.last.outcome.text.map((t) => `  ${t}`)]
    : []),
  '画面の文：',
  ...(entered(play) || !beat.situation ? beat.text : beat.situation).map((t) => `  ${t}`),
  '手札（画面と同じ並び。しぼっているときは、出てきた札と白紙の札だけ）：',
  ...beat.sceneCards
    .filter((c) => isOpen(c, play.tried, havingOf(play.held)))
    .filter((c) => play.focus === undefined || c.after === play.focus)
    .map(
      (c) =>
        `  ${c.card.name}（この場面の札）${play.tried.includes(c.card.id) ? '・もう出した' : ''}`,
    ),
  ...(play.focus === undefined
    ? [
        ...play.held.map((h) => mark(h.card, h.group, true)),
        ...handOf(book, play.character).map((c) => mark(c, '手札', false)),
      ]
    : []),
  '  白紙の札',
];
process.stdout.write(`${out.join('\n')}\n`);
