import { FATE } from '../game/party/fate.ts';
import { lastOf, type Declaration } from '../game/footprint/footprint.ts';
import { cardOf } from '../card/character.ts';
import type { Card, Character, CharacterBook, PlayedCard } from '../card/types.ts';
import { currentBeat, type Play } from '../game/play.ts';
import { unfocus } from '../game/progress/declare.ts';
import { maxVitalsOf, characterLines, leaderOf } from '../game/party/members.ts';
import { playFate } from '../game/progress/fate.ts';
import { FLEE, playAct, playMove } from '../game/progress/act.ts';
import { actionCard } from '../game/progress/answer.ts';
import { playCard } from '../game/progress/card.ts';
import { playEquip } from '../game/progress/equip.ts';
import { playSplit } from '../game/progress/split.ts';
import { beginParty } from '../game/progress/start.ts';
import { trailText, type TrailScene } from '../game/footprint/trail.ts';
import { headline, type IssueDraft } from '../proposal/draft.ts';
import type { Scenario } from '../scenario/types.ts';
import type { ReportState, Step } from '@cartagraph/schema/game/report.ts';

/** 状態の並び（steps）から、AI が replay で同じシーンを作り直して直す（#58） */

export interface ReportWhere {
  url: string;
  commit: string;
  reading: boolean;
}

/** だれでも読める Issue に、冒険者の番号は書かない */
const unnumbered = (ch: Character): Character => ({ ...ch, id: undefined });

function stepOf(d: Declaration): Step {
  if (d.do === 'flee') return { card: FLEE.id };
  if (d.do === 'fate') return { card: FATE.id, dice: d.dice };
  if (d.do === 'equip') return { card: d.id, equip: d.on ? 'on' : 'off' };
  if (d.do === 'split') return { card: 'split', split: d.who };
  if (d.do === 'move') {
    const { do: _, name: card, ...rest } = d;
    return { card, ...rest };
  }
  const { do: _, id: card, ...rest } = d;
  return { card, ...rest };
}

export const reportState = (play: Play): ReportState => ({
  scenario: play.scenario.id,
  character: unnumbered(leaderOf(play.party).character),
  ...(play.party.length > 1
    ? { followers: play.party.slice(1).map((m) => unnumbered(m.character)) }
    : {}),
  steps: play.footprints.flatMap((f) => (f.declared ? [stepOf(f.declared)] : [])),
  focused: play.focus !== undefined,
});

function cardIn(play: Play, book: CharacterBook, id: string): PlayedCard {
  const scene = currentBeat(play).sceneCards.find((c) => c.card.id === id);
  if (scene) return actionCard(scene, book.features);
  const held = play.held.find((h) => h.card.id === id);
  if (held) return held.card;
  return cardOf(book, id);
}

function replayStep(p: Play, book: CharacterBook, step: Step): Play {
  const { card, dice, target, by, equip } = step;
  const fixed = dice && (() => dice);
  if (p.now.in === 'trial') return playFate(p, fixed);
  if (step.split) return playSplit(p, step.split);
  if (equip) return playEquip(p, card, equip === 'on');
  if (p.now.in === 'scene') return playCard(p, cardIn(p, book, card), fixed, () => step.who ?? 0);
  if (by !== undefined) return playMove(p, by, card, target);
  const act = card === FLEE.id ? 'flee' : book.acts[card];
  if (!act) throw new Error(`技 "${card}" がありません`);
  return playAct(p, act, target, fixed);
}

export function replay(
  scenario: Scenario,
  book: CharacterBook,
  state: ReportState,
  known?: Scenario[],
): Play {
  const party = [state.character, ...(state.followers ?? [])];
  const start = beginParty(scenario, book, party, known);
  const play = state.steps.reduce((p, step) => replayStep(p, book, step), start);
  return state.focused ? play : unfocus(play);
}

function hpLines(play: Play): string[] {
  const members = play.party;
  return members.map((m) => {
    const max = maxVitalsOf(m);
    const who = members.length > 1 ? `${m.character.name}の` : '';
    return `- ${who}HP：${String(m.hp)}／${String(max.hp)}${max.mp > 0 ? `・MP：${String(m.mp)}／${String(max.mp)}` : ''}`;
  });
}

export function draftReport(
  play: Play,
  hand: Card[],
  note: string,
  where: ReportWhere,
  trail: TrailScene[],
): IssueDraft {
  const trimmed = note.trim();
  const beat = currentBeat(play);
  const last = lastOf(play);
  const shown = where.reading ? '出た文を、窓で読んでいるところ' : 'カードを選んでいるところ';
  return {
    title: `気づき：${play.scenario.title}／${beat.title}：${headline(trimmed)}`,
    body: [
      '## 気づいたこと',
      '',
      trimmed,
      '',
      '## どこで',
      '',
      `- シナリオ：${play.scenario.title}（${play.scenario.id}）`,
      `- シーン：${beat.title}（${play.beatId}）・${shown}`,
      ...(last ? [`- 直前に出したカード：${last.card.name}`] : []),
      ...characterLines(play.party),
      `- 手札：${hand.map((c) => `${c.name}（${c.kind}）`).join('、')}`,
      ...(play.held.length > 0
        ? [`- 仲間・持ち物：${play.held.map((h) => h.card.name).join('、')}`]
        : []),
      ...hpLines(play),
      `- 足跡：${trailText(trail)}`,
      `- 画面：${where.url}`,
      `- アプリのバージョン：${where.commit || '（分からない）'}`,
      '',
      'スクリーンショットがあれば、この Issue に貼ってください。',
      '',
      `<!-- cartagraph-report ${JSON.stringify(reportState(play))} -->`,
    ].join('\n'),
  };
}

const MARK = /<!-- cartagraph-report (.*?) -->/;

/** 形は確かめないので、@cartagraph/schema の parseReportState で読む */
export function reportJson(body: string): unknown {
  const json = MARK.exec(body)?.[1];
  return json === undefined ? undefined : JSON.parse(json);
}
