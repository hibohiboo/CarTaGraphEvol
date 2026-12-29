import { cardOf } from '../card/character.ts';
import type { Card, Character, CharacterBook } from '../card/types.ts';
import {
  currentBeat,
  maxVitalsOf,
  playAct,
  playCard,
  playEquip,
  playFate,
  playMove,
  beginParty,
  unfocus,
  type Play,
} from '../game/play.ts';
import { characterLines, leaderOf } from '../game/members.ts';
import { trailText, type TrailScene } from '../game/trail.ts';
import type { Step } from '@cartagraph/schema/game/report.ts';
import { headline, type IssueDraft } from '../proposal/draft.ts';
import type { Scenario } from '../scenario/types.ts';
import type { ReportState } from '@cartagraph/schema/game/report.ts';

/** 状態の並び（steps）から、AI が replay で同じシーンを作り直して直す（#58） */

export interface ReportWhere {
  url: string;
  commit: string;
  reading: boolean;
}

/** だれでも読める Issue に、冒険者の番号は書かない */
const unnumbered = (ch: Character): Character => ({ ...ch, id: undefined });

export const reportState = (play: Play): ReportState => ({
  scenario: play.scenario.id,
  character: unnumbered(leaderOf(play.party).character),
  ...(play.party.length > 1
    ? { followers: play.party.slice(1).map((m) => unnumbered(m.character)) }
    : {}),
  steps: play.footprints.map((f) => ({
    card: f.card.id,
    ...(f.dice ? { dice: f.dice } : {}),
    ...(f.target === undefined ? {} : { target: f.target }),
    ...(f.by === undefined ? {} : { by: f.by }),
    ...(f.equip ? { equip: f.equip } : {}),
    ...(f.who === undefined ? {} : { who: f.who }),
  })),
  focused: play.focus !== undefined,
});

function cardIn(play: Play, book: CharacterBook, id: string): Card {
  const scene = currentBeat(play).sceneCards.find((c) => c.card.id === id);
  if (scene) return scene.card;
  const held = play.held.find((h) => h.card.id === id);
  if (held) return held.card;
  return cardOf(book, id);
}

function replayStep(p: Play, book: CharacterBook, step: Step): Play {
  const { card, dice, target, by, equip } = step;
  const fixed = dice && (() => dice);
  if (p.now.in === 'trial') return playFate(p, fixed);
  if (equip) return playEquip(p, card, equip === 'on');
  if (p.now.in === 'scene') return playCard(p, cardIn(p, book, card), fixed, () => step.who ?? 0);
  if (by !== undefined) return playMove(p, by, card, target);
  const act = card === 'flee' ? 'flee' : book.acts[card];
  if (!act) throw new Error(`技 "${card}" がありません`);
  return playAct(p, act, target, fixed);
}

export function replay(scenario: Scenario, book: CharacterBook, state: ReportState): Play {
  const start = beginParty(scenario, book, [state.character, ...(state.followers ?? [])]);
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
      ...(play.last ? [`- 直前に出したカード：${play.last.card.name}`] : []),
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
