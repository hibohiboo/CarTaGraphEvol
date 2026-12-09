import { describe, expect, it } from 'vitest';
import bookJson from '../../../../data/character.json';
import caveJson from '../../../../scenarios/cave.json';
import { cardOf, handOf } from '../../src/card/character.ts';
import { currentBeat, playCard, startPlay, unfocus, type Play } from '../../src/game/play.ts';
import { parseReportState } from '@cartagraph/schema/game/report.ts';
import { draftReport, replay, reportJson, reportState } from '../../src/report/report.ts';

const readReport = (body: string) => {
  const raw = reportJson(body);
  return raw === undefined ? undefined : parseReportState(raw);
};
import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';

const book = parseCharacterBook(bookJson);
const cave = parseScenario(caveJson);
const character = { name: 'リオ', origin: 'mountain', forte: 'craft' };

/** その場面の場面の札・配られた札から、id で札を出す */
const put = (play: Play, id: string, dice?: [number, number]): Play => {
  const card =
    currentBeat(play).sceneCards.find((c) => c.card.id === id)?.card ??
    play.held.find((h) => h.card.id === id)?.card ??
    cardOf(book, id);
  return dice ? playCard(play, card, () => dice) : playCard(play, card);
};

const where = { url: 'https://example.test/', commit: 'abc1234', reading: false };

describe('気づき（#58）', () => {
  it('判定の出目も足跡に残り、状態の並びから同じ場面を作り直せる', () => {
    let play = startPlay(cave, character);
    play = put(play, 'team-up');
    play = put(play, 'answer', [1, 1]);
    expect(play.beatId).toBe('plain');
    const again = replay(cave, book, reportState(play));
    expect(again.beatId).toBe('plain');
    expect(again.footprints).toEqual(play.footprints);
    expect(again.held).toEqual(play.held);
  });
  it('しぼり（#54）を外していたことも作り直す', () => {
    let play = put(startPlay(cave, character), 'look-mina');
    play = put(play, 'mina-bag');
    expect(replay(cave, book, reportState(play)).focus).toBe('look-mina');
    const back = unfocus(play);
    const again = replay(cave, book, reportState(back));
    expect(again.focus).toBeUndefined();
    expect(again.tried).toEqual(['look-mina', 'mina-bag']);
  });
  it('Issue の本文の末尾に、作り直すための状態を JSON で置く', () => {
    const play = put(startPlay(cave, character), 'look-mina');
    const draft = draftReport(play, handOf(book, character), '鞄の文が長い\n二行目', where);
    expect(draft.title).toBe('気づき：洞窟の実地試験／受付：鞄の文が長い');
    const json = /<!-- cartagraph-report (.*) -->/.exec(draft.body)?.[1] ?? '';
    expect(JSON.parse(json)).toEqual(reportState(play));
    expect(draft.body).toContain('- アプリの版：abc1234');
  });
});

describe('気づきの本文を読む（#58）', () => {
  it('本文の末尾の状態を読み戻す', () => {
    const play = put(put(startPlay(cave, character), 'team-up'), 'answer', [6, 5]);
    const draft = draftReport(play, handOf(book, character), 'x', where);
    expect(readReport(draft.body)).toEqual(reportState(play));
  });
  it('状態が無ければ undefined、出目が 1〜6 でなければ止まる', () => {
    expect(readReport('ふつうの Issue')).toBeUndefined();
    const bad = `<!-- cartagraph-report ${JSON.stringify({
      scenario: 'cave',
      character,
      steps: [{ card: 'answer', dice: [7, 1] }],
      focused: false,
    })} -->`;
    expect(() => readReport(bad)).toThrow('気づき.steps[0].dice[0]');
  });
});
