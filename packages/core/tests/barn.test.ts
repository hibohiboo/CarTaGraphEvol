import { describe, expect, it } from 'vitest';
import barnJson from '../../../scenarios/barn.json';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import type { Dice } from '../src/game/play.ts';
import { characterLines } from '../src/game/members.ts';
import { bonusText } from '../src/game/messages.ts';
import { beginPlay, birthsOf, currentBeat, havingIds, isOpen } from '../src/game/play.ts';
import { trailOf } from '../src/game/trail.ts';
import { featureOf } from '../src/card/features.ts';
import { checkScenario } from '../src/scenario/check.ts';
import { outcomesOf } from '../src/scenario/dealt.ts';
import { book, put } from './cave.ts';

const barn = parseScenario(barnJson);
const child = { name: 'リオ' };
const waysOut = (beat: string) =>
  outcomesOf(barn).flatMap((o) => (o.beat === beat && o.outcome.to ? [o.outcome] : []));
const plays = (dice: Dice, ...ids: string[]) =>
  ['take-quest', ...ids].reduce((p, id) => put(p, id, dice), beginPlay(barn, book, child));
const withBroom = (birth: string) =>
  put(put(beginPlay(barn, book, { ...child, birth }), 'take-quest'), 'hold-broom', [2, 3]).last;
const lines = (birth?: string) =>
  characterLines(beginPlay(barn, book, { ...child, ...(birth ? { birth } : {}) }));
const broomed = (dice: Dice) => {
  const { found = [], keepsakes = [] } = plays(dice, 'hold-broom');
  return [
    ...found.map((f) => featureOf(book, f.feature).name),
    ...keepsakes.map((k) => k.card.name),
  ];
};

describe('1話目「納屋裏の冒険者ギルド」（#218）', () => {
  it('検査に通る', () => {
    expect(checkScenario(barn, book)).toEqual([]);
  });
  it('ドラゴンをどう切り抜けても、本当の面に裏返り、できるようになったことのカードが1枚見つかる', () => {
    const ways = waysOut('yard');
    expect(ways.length).toBeGreaterThan(5);
    for (const o of ways) {
      expect(o.flip?.[0]?.name).toMatch(
        /^(怒った|すました|食いしんぼうの)ガチョウ$|^ガチョウの母さん$/,
      );
      expect(o.feature).toHaveLength(1);
    }
  });
  it('宝の山は、どう探しても藁の山になる', () => {
    const ways = waysOut('yard-hay');
    expect(new Set(ways.map((o) => o.flip?.[0]?.name))).toEqual(new Set(['藁の山']));
  });
  it('子供の手札で切り抜けられ、裏返った面は旅路ボードに残る', () => {
    const play = plays([1, 1], 'run', 'chat');
    expect(currentBeat(play).title).toBe('報告');
    expect(trailOf(play, book).flatMap((t) => t.field?.map((f) => f.back?.name) ?? [])).toEqual([
      '怒ったガチョウ',
      '藁の山',
    ]);
  });
  it('デッキのカードはドラゴンの庭でだけ見つかるので、1回の冒険で1枚になる（#222）', () => {
    const spots = outcomesOf(barn).filter((o) => o.outcome.feature);
    expect(spots.every((o) => o.beat === 'yard' && o.outcome.to)).toBe(true);
  });
  it('先へ進む手には、どれも思い出のカードが付く（#222）', () => {
    for (const beat of ['yard', 'yard-hay', 'desk-again']) {
      expect(waysOut(beat).filter((o) => o.keepsake?.length !== 1)).toEqual([]);
    }
  });
  it('ほうきの判定に失敗すると、追い払ったカードでなく、逃げたカードが見つかる', () => {
    expect(broomed([6, 6])).toEqual(['一歩も引かない', '竜払い']);
    expect(broomed([1, 1])).toEqual(['逃げまわる', '逃げ足']);
  });
  it('農家の生まれは、ガチョウの判定に＋1する（#270）', () => {
    const farmer = withBroom('born-farmer')?.roll;
    expect(farmer).toMatchObject({ bonus: 2, ok: true, birth: '農家の生まれ' });
    expect(farmer && bonusText(farmer)).toBe('＋1＋1（農家の生まれ）');
    const hunter = withBroom('born-hunter')?.roll;
    expect(hunter).toMatchObject({ bonus: 1, ok: false });
    expect(hunter && bonusText(hunter)).toBe('＋1');
  });
  it('羊飼いの生まれのときだけ、羊のようになだめられる（#270）', () => {
    const calm = barn.beats['yard']?.sceneCards.find((c) => c.card.id === 'calm-like-sheep');
    const opens = (birth?: string) => {
      const play = beginPlay(barn, book, { ...child, ...(birth ? { birth } : {}) });
      return calm && isOpen(calm, [], havingIds(play.held, birthsOf(play)));
    };
    expect(opens('born-shepherd')).toBe(true);
    expect(opens('born-farmer')).toBe(false);
    expect(opens()).toBe(false);
  });
  it('報告と提案に、子供の生まれが出る（#270）', () => {
    expect(lines('born-farmer')).toEqual(['- キャラクター：リオ（農家の生まれの子供）']);
    expect(lines()).toEqual(['- キャラクター：リオ（子供）']);
  });
});
