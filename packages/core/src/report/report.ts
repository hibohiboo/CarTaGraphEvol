import { cardOf } from '../card/character.ts';
import type { Card, Character, CharacterBook } from '../card/types.ts';
import { currentBeat, playCard, startPlay, unfocus, type Dice, type Play } from '../game/play.ts';
import type { IssueDraft } from '../proposal/draft.ts';
import type { Scenario } from '../scenario/types.ts';
import { list, record, str } from '../shape.ts';

/**
 * 気づき（#58）：遊んでいる画面から、気づいたことを状態ごと Issue にする。
 * 状態の並び（steps）を、AI が replay で同じ場面に作り直して直す。
 */

/** 1手：出した札の id と、判定の出目 */
export interface Step {
  card: string;
  dice?: Dice;
}

/** 作り直すための状態。Issue の本文の末尾に JSON で置く（cartagraph-report） */
export interface ReportState {
  scenario: string;
  character: Character;
  steps: Step[];
  /** しぼりを外していたら false（#54） */
  focused: boolean;
}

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
  steps: play.footprints.map((f) =>
    f.dice ? { card: f.card.id, dice: f.dice } : { card: f.card.id },
  ),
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

/** 状態の並びをなぞって、送ったときの場面を作り直す */
export function replay(scenario: Scenario, book: CharacterBook, state: ReportState): Play {
  let play = startPlay(scenario, state.character);
  for (const s of state.steps) {
    const card = cardIn(play, book, s.card);
    const dice = s.dice;
    play = dice ? playCard(play, card, () => dice) : playCard(play, card);
  }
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
      `- キャラクター：${play.character.name}（生まれ ${play.character.origin}・得意 ${play.character.forte}）`,
      `- 手札：${hand.map((c) => `${c.name}（${c.kind}）`).join('、')}`,
      ...(play.held.length > 0
        ? [`- 仲間・持ち物：${play.held.map((h) => h.card.name).join('、')}`]
        : []),
      ...(play.scenario.limit
        ? [`- 傷：${String(play.hurt)}／${String(play.scenario.limit.hurt)}`]
        : []),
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

const dieOf = (v: unknown, where: string): number => {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 6) {
    throw new Error(`${where} は 1〜6 の整数`);
  }
  return v;
};

/** Issue の本文から、作り直すための状態を読む。無ければ undefined、形が違えば止まる */
export function readReport(body: string): ReportState | undefined {
  const json = MARK.exec(body)?.[1];
  if (json === undefined) return undefined;
  const o = record(JSON.parse(json), '気づき');
  const ch = record(o.character, '気づき.character');
  return {
    scenario: str(o.scenario, '気づき.scenario'),
    character: {
      name: str(ch.name, '気づき.character.name'),
      origin: str(ch.origin, '気づき.character.origin'),
      forte: str(ch.forte, '気づき.character.forte'),
    },
    steps: list(o.steps, '気づき.steps').map((x, i) => {
      const where = `気づき.steps[${String(i)}]`;
      const step = record(x, where);
      const card = str(step.card, `${where}.card`);
      if (step.dice === undefined) return { card };
      const d = list(step.dice, `${where}.dice`);
      return { card, dice: [dieOf(d[0], `${where}.dice[0]`), dieOf(d[1], `${where}.dice[1]`)] };
    }),
    focused: o.focused === true,
  };
}
