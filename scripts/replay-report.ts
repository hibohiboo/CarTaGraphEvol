/** 使い方：gh api repos/<owner>/<repo>/issues/<番号> --jq .body | npx tsx scripts/replay-report.ts */
import { lastOf } from '@cartagraph/core/game/footprint/footprint.ts';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import { partyHand } from '@cartagraph/core/game/party/members.ts';
import { heldHere, membersHere } from '@cartagraph/core/game/party/split.ts';
import { hasEnteredScene, showsSituation } from '@cartagraph/core/game/footprint/messages.ts';
import { canAnswer, isOpen, havingOf } from '@cartagraph/core/game/progress/answer.ts';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import { replay, reportJson } from '@cartagraph/core/report/report.ts';
import { scenarioById } from '@cartagraph/core/scenario/try/battle-only.ts';
import { parseReportState } from '@cartagraph/schema/game/report.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { readJson, root } from './repo-files.ts';

const raw = reportJson(readFileSync(0, 'utf8'));
const state = raw === undefined ? undefined : parseReportState(raw);
if (!state) {
  process.stderr.write('本文に cartagraph-report がありません\n');
  process.exit(1);
}
const book = parseCharacterBook(readJson('data/character.json'));
const known = readdirSync(join(root, 'scenarios')).map((f) =>
  parseScenario(readJson(`scenarios/${f}`)),
);
const scenario = scenarioById(known, state.scenario);
if (!scenario) throw new Error(`シナリオ "${state.scenario}" がありません`);
const play = replay(scenario, book, state, known);
const mark = (card: Card, group: string, held: boolean): string => {
  const why = play.tried.includes(card.id)
    ? '・もう出した'
    : canAnswer(currentBeat(play), card, held)
      ? ''
      : '・このシーンでは出せない';
  return `  ${card.name}（${group}）${why}`;
};
const beat = currentBeat(play);
const last = lastOf(play);
const out = [
  `シナリオ：${scenario.title}（${scenario.id}）`,
  `シーン：${beat.title}（${play.beatId}）${hasEnteredScene(play) ? '・入ったところ' : '・とどまっている'}`,
  ...(last ? [`直前のカード：${last.card.name}`, ...last.outcome.text.map((t) => `  ${t}`)] : []),
  '画面の文：',
  ...[
    ...(hasEnteredScene(play) || !beat.situation ? beat.text : []),
    ...(showsSituation(play) ? (beat.situation ?? []) : []),
  ].map((t) => `  ${t}`),
  '手札（画面と同じ並び。しぼっているときは、出てきたカードと白紙のカードだけ）：',
  ...beat.sceneCards
    .filter((c) => isOpen(c, play.tried, havingOf(play)))
    .filter((c) => play.focus === undefined || c.after === play.focus)
    .map(
      (c) =>
        `  ${c.card.name}（このシーンの行動）${play.tried.includes(c.card.id) ? '・もう出した' : ''}`,
    ),
  ...(play.focus === undefined
    ? [
        ...heldHere(play).map((h) => mark(h.card, h.group, true)),
        ...partyHand(book, membersHere(play)).map(({ card: c }) => mark(c, '手札', false)),
      ]
    : []),
  '  白紙のカード',
];
process.stdout.write(`${out.join('\n')}\n`);
