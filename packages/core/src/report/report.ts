import { cardOf, statsOf } from '../card/character.ts';
import type { Card, CharacterBook } from '../card/types.ts';
import {
  currentBeat,
  playAct,
  playCard,
  playMove,
  startPlay,
  unfocus,
  type Play,
} from '../game/play.ts';
import type { Step } from '@cartagraph/schema/game/report.ts';
import type { IssueDraft } from '../proposal/draft.ts';
import type { Scenario } from '../scenario/types.ts';
import type { ReportState } from '@cartagraph/schema/game/report.ts';

/**
 * 気づき（#58）：遊んでいる画面から、気づいたことを状態ごと Issue にする。
 * 状態の並び（steps）を、AI が replay で同じ場面に作り直して直す。
 * 状態の形（ReportState）の正は @cartagraph/schema の game/report.ts。
 */

/** 送ったときの画面のこと */
export interface ReportWhere {
  url: string;
  /** アプリの版（ビルドした commit） */
  commit: string;
  /** メッセージの窓で応えを読んでいたか（#50） */
  reading: boolean;
}

export const reportState = (play: Play): ReportState => ({
  scenario: play.scenario.id,
  character: play.character,
  steps: play.footprints.map((f) => ({
    card: f.card.id,
    ...(f.dice ? { dice: f.dice } : {}),
    ...(f.target === undefined ? {} : { target: f.target }),
    ...(f.by === undefined ? {} : { by: f.by }),
  })),
  focused: play.focus !== undefined,
});

/** その場面で出せた札を id から引く：場面の札・配られた札・自分の札の順 */
function cardIn(play: Play, book: CharacterBook, id: string): Card {
  const scene = currentBeat(play).sceneCards.find((c) => c.card.id === id);
  if (scene) return scene.card;
  const held = play.held.find((h) => h.card.id === id);
  if (held) return held.card;
  return cardOf(book, id);
}

/** 1手をなぞる。戦闘の最中なら技か、指示した仲間の行動（#109）を出し（#102）、そうでなければ札を出す */
function replayStep(p: Play, book: CharacterBook, { card, dice, target, by }: Step): Play {
  const fixed = dice && (() => dice);
  if (!p.battle) return playCard(p, cardIn(p, book, card), fixed);
  if (by !== undefined) return playMove(p, by, card, target);
  const act = card === 'flee' ? 'flee' : book.acts[card];
  if (!act) throw new Error(`技 "${card}" がありません`);
  return playAct(p, act, target, fixed);
}

/** 状態の並びをなぞって、送ったときの場面を作り直す */
export function replay(scenario: Scenario, book: CharacterBook, state: ReportState): Play {
  const start = startPlay(scenario, state.character, statsOf(book, state.character));
  const play = state.steps.reduce((p, step) => replayStep(p, book, step), start);
  return state.focused ? play : unfocus(play);
}

/** 気づきの Issue の中身 */
export function draftReport(
  play: Play,
  hand: Card[],
  note: string,
  where: ReportWhere,
): IssueDraft {
  const trimmed = note.trim();
  const head = trimmed.split('\n')[0] ?? '';
  const short = head.length > 30 ? `${head.slice(0, 30)}…` : head;
  const beat = currentBeat(play);
  const steps = play.footprints
    .map((f) => {
      const roll = f.dice ? `（出目 ${String(f.dice[0])}＋${String(f.dice[1])}）` : '';
      return `${f.beatId}:${f.card.name}${roll}`;
    })
    .join(' → ');
  const shown = where.reading ? '札の応えを、窓で読んでいるところ' : '札を選んでいるところ';
  return {
    title: `気づき：${play.scenario.title}／${beat.title}：${short}`,
    body: [
      '## 気づいたこと',
      '',
      trimmed,
      '',
      '## どこで',
      '',
      `- シナリオ：${play.scenario.title}（${play.scenario.id}）`,
      `- 場面：${beat.title}（${play.beatId}）・${shown}`,
      ...(play.last ? [`- 直前に出した札：${play.last.card.name}`] : []),
      `- キャラクター：${play.character.name}（生まれ ${play.character.origin}・職業 ${play.character.job}）`,
      `- 手札：${hand.map((c) => `${c.name}（${c.kind}）`).join('、')}`,
      ...(play.held.length > 0
        ? [`- 仲間・持ち物：${play.held.map((h) => h.card.name).join('、')}`]
        : []),
      `- HP：${String(play.hp)}／${String(play.stats.hp)}${play.stats.mp > 0 ? `・MP：${String(play.mp)}／${String(play.stats.mp)}` : ''}`,
      `- 足跡：${steps || 'まだ札を出していない'}`,
      `- 画面：${where.url}`,
      `- アプリの版：${where.commit || '（分からない）'}`,
      '',
      'スクリーンショットがあれば、この Issue に貼ってください。',
      '',
      `<!-- cartagraph-report ${JSON.stringify(reportState(play))} -->`,
    ].join('\n'),
  };
}

const MARK = /<!-- cartagraph-report (.*?) -->/;

/**
 * Issue の本文から、作り直すための状態の JSON を取り出す。無ければ undefined。
 * 形は確かめないので、@cartagraph/schema の parseReportState で読む（#70）
 */
export function reportJson(body: string): unknown {
  const json = MARK.exec(body)?.[1];
  return json === undefined ? undefined : JSON.parse(json);
}
