import { lastOf } from '../src/game/footprint/footprint.ts';
import { describe, expect, it } from 'vitest';
import barnJson from '../../../scenarios/barn.json';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { characterLines } from '../src/game/party/members.ts';
import { bonusText } from '../src/game/footprint/messages.ts';
import { beginPlay } from '../src/game/progress/start.ts';
import { currentBeat } from '../src/game/play.ts';
import { havingOf, isOpen } from '../src/game/progress/answer.ts';
import { trailOf } from '../src/game/footprint/trail.ts';
import { checkScenario } from '../src/scenario/check.ts';
import { outcomesOf } from '../src/scenario/dealt.ts';
import { book, put } from './cave.ts';

const barn = parseScenario(barnJson);
const child = { name: 'リオ' };
const waysOut = (beat: string) =>
  outcomesOf(barn).flatMap((o) => (o.beat === beat && o.outcome.to ? [o.outcome] : []));
const plays = (...ids: string[]) =>
  ['take-quest', ...ids].reduce((p, id) => put(p, id), beginPlay(barn, book, child));
/** 1話目に判定は無いので、タグのある判定を足して確かめる */
const rolling = parseScenario({
  ...barn,
  beats: {
    ...barn.beats,
    yard: {
      ...barn.beats['yard'],
      sceneCards: barn.beats['yard']?.sceneCards.map((c) =>
        c.card.id === 'hold-broom'
          ? {
              ...c,
              outcome: {
                ...c.outcome,
                roll: { kind: '力わざ', target: 7, topic: '家畜', failure: c.outcome },
              },
            }
          : c,
      ),
    },
  },
});
const withBroom = (birth: string) =>
  lastOf(
    put(put(beginPlay(rolling, book, { ...child, birth }), 'take-quest'), 'hold-broom', [2, 3]),
  );
const lines = (birth?: string) =>
  characterLines(beginPlay(barn, book, { ...child, ...(birth ? { birth } : {}) }).party);
describe('1話目「納屋裏の冒険者ギルド」（#218）', () => {
  it('検査に通る', () => {
    expect(checkScenario(barn, book)).toEqual([]);
  });
  it('ドラゴンをどう切り抜けても、本当の面に裏返る', () => {
    const ways = waysOut('yard');
    expect(ways.length).toBeGreaterThan(5);
    for (const o of ways) {
      expect(o.flip?.[0]?.name).toMatch(
        /^(怒った|すました|食いしんぼうの)ガチョウ$|^ガチョウの母さん$/,
      );
    }
  });
  it('宝の山は、どう探しても藁の山になる', () => {
    const ways = waysOut('yard-hay');
    expect(new Set(ways.map((o) => o.flip?.[0]?.name))).toEqual(new Set(['藁の山']));
  });
  it('子供の手札で切り抜けられ、裏返った面は旅路ボードに残る', () => {
    const play = plays('run', 'chat');
    expect(currentBeat(play).title).toBe('報告');
    expect(trailOf(play, book).flatMap((t) => t.field?.map((f) => f.back?.name) ?? [])).toEqual([
      '怒ったガチョウ',
      '藁の山',
    ]);
  });
  it('特徴のカードは見つからない（決定 0066）', () => {
    expect(outcomesOf(barn).filter((o) => o.outcome.feature)).toEqual([]);
  });
  it('先へ進む手には、どれも思い出のカードが付く（#222）', () => {
    for (const beat of ['yard', 'yard-hay', 'desk-again']) {
      expect(waysOut(beat).filter((o) => o.keepsake?.length !== 1)).toEqual([]);
    }
  });
  it('判定が無い（#314）', () => {
    expect(outcomesOf(barn).filter((o) => o.outcome.roll)).toEqual([]);
  });
  it('農家育ちは、家畜の判定に＋1する（#270）', () => {
    const farmer = withBroom('born-farmer')?.roll;
    expect(farmer).toMatchObject({ bonus: 2, ok: true, birth: '農家育ち' });
    expect(farmer && bonusText(farmer)).toBe('＋1＋1（農家育ち）');
    const hunter = withBroom('born-hunter')?.roll;
    expect(hunter).toMatchObject({ bonus: 1, ok: false });
    expect(hunter && bonusText(hunter)).toBe('＋1');
  });
  it('羊飼い育ちのときだけ、羊のようになだめられる（#270）', () => {
    const calm = barn.beats['yard']?.sceneCards.find((c) => c.card.id === 'calm-like-sheep');
    const opens = (birth?: string) => {
      const play = beginPlay(barn, book, { ...child, ...(birth ? { birth } : {}) });
      return calm && isOpen(calm, [], havingOf(play));
    };
    expect(opens('born-shepherd')).toBe(true);
    expect(opens('born-farmer')).toBe(false);
    expect(opens()).toBe(false);
  });
  it('報告と提案に、はじめに選んだ特徴が出る（#270）', () => {
    expect(lines('born-farmer')).toEqual(['- キャラクター：リオ（農家育ちの子供）']);
    expect(lines()).toEqual(['- キャラクター：リオ（子供）']);
  });
});
