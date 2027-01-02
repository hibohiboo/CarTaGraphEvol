import { expect, it } from 'vitest';
import type { Scenario } from '@cartagraph/schema/game/scenario.ts';
import { beat, book, character, ending } from '@cartagraph/schema/tests/fixtures.ts';
import { battleOf } from '../../../src/game/play.ts';
import { playAct } from '../../../src/game/progress/act.ts';
import { beginParty } from '../../../src/game/progress/start.ts';
import { replay, reportState } from '../../../src/report/report.ts';
import { battlesIn, scenarioById } from '../../../src/scenario/try/battle-only.ts';
import { scenarioFile } from '../../../src/scenario/edit.ts';

const rat = { id: 'r', name: '鼠', hp: 2, speed: 1, evade: 2, moves: [] };
const story: Scenario = {
  id: 'cellar',
  title: '地下室',
  summary: '',
  kind: 'exam',
  start: 'a',
  beats: {
    a: beat({ title: 'はじめ' }),
    fight: beat({ title: '戦い', battle: { foes: [rat], win: 'w', lose: 'w' } }),
    w: ending(),
  },
};

it('話の戦闘だけを取り出すと、すぐ戦闘が始まり、勝つと終わる（#460）', () => {
  const [only, ...rest] = battlesIn(story);
  if (!only) throw new Error('戦闘がありません');
  expect(rest).toEqual([]);
  const start = beginParty(only, book, [character]);
  expect(battleOf(start)).toBeDefined();
  const hit = book.acts.hit;
  if (!hit) throw new Error('hit');
  const won = playAct(start, hit, undefined, () => [6, 6]);
  expect(only.beats[won.beatId]).toMatchObject({ title: '勝った', end: true });
});

it('戦闘だけの話も、id から引いて作り直せる。直す先は、もとの話のファイル（#460）', () => {
  const id = 'cellar/fight';
  const only = scenarioById([story], id);
  if (!only) throw new Error('戦闘がありません');
  const start = beginParty(only, book, [character]);
  const again = replay(only, book, reportState(start));
  expect([reportState(start).scenario, again.beatId]).toEqual([id, 'fight']);
  expect(scenarioFile(id)).toBe(scenarioFile(story.id));
});
