import { describe, expect, it } from 'vitest';
import rainJson from '../../../scenarios/rain.json';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import {
  beginPlay,
  birthsOf,
  currentBeat,
  havingIds,
  isOpen,
  type Dice,
} from '../src/game/play.ts';
import { checkScenario } from '../src/scenario/check.ts';
import { outcomesOf } from '../src/scenario/dealt.ts';
import { book, put } from './cave.ts';

const rain = parseScenario(rainJson);
const child = { name: 'リオ' };
const waysOut = (beat: string) =>
  outcomesOf(rain).flatMap((o) => (o.beat === beat && o.outcome.to ? [o.outcome] : []));
const plays = (dice: Dice, ...ids: string[]) =>
  ['take-slime', ...ids].reduce((p, id) => put(p, id, dice), beginPlay(rain, book, child));
const onlyFor = (birth: string) => {
  const play = beginPlay(rain, book, { ...child, birth });
  const having = havingIds(play.held, birthsOf(play));
  return Object.values(rain.beats).flatMap((b) =>
    b.sceneCards.filter((c) => c.when && isOpen(c, [], having)).map((c) => c.card.name),
  );
};

describe('2話目「雨あがりのポヨ」（#230）', () => {
  it('検査に通り、1話目の続きになっている', () => {
    expect(checkScenario(rain, book)).toEqual([]);
    expect(rain.follows).toBe('barn');
  });
  it('だれも傷つかず、戦闘も無い', () => {
    expect(outcomesOf(rain).filter((o) => o.outcome.hurt)).toEqual([]);
    expect(Object.values(rain.beats).filter((b) => b.battle)).toEqual([]);
  });
  it('猟師・よろず屋・薬師の生まれだけの行動カードが、1枚ずつある', () => {
    expect(onlyFor('born-hunter')).toEqual(['ぬれた跡をたどる']);
    expect(onlyFor('born-shop')).toEqual(['高いお皿を見分ける']);
    expect(onlyFor('born-herbalist')).toEqual(['窓を開けて日を入れる']);
    expect(onlyFor('born-farmer')).toEqual([]);
  });
  it('農家と羊飼いは、台所の判定に＋1が付く', () => {
    const topics = rain.beats['kitchen']?.sceneCards.flatMap((c) => c.outcome.roll?.topic ?? []);
    expect(topics).toEqual(['家畜', '獣']);
  });
  it('特徴は大きいポヨの所でだけ、1枚見つかり、先へ進む手には思い出のカードが付く', () => {
    const spots = outcomesOf(rain).filter((o) => o.outcome.feature);
    expect(spots.every((o) => o.beat === 'shelf' && o.outcome.to)).toBe(true);
    expect(waysOut('shelf').filter((o) => o.feature?.length !== 1)).toEqual([]);
    for (const beat of ['kitchen', 'shelf', 'report']) {
      expect(waysOut(beat).filter((o) => o.keepsake?.length !== 1)).toEqual([]);
    }
  });
  it('判定にすべて失敗しても、パンの耳を使っても、結末に着く', () => {
    const ends = [
      plays([1, 1], 'sweep-slime', 'climb-shelf', 'tell-truth'),
      plays([1, 1], 'lure-slime', 'hug-shelf', 'report-maou'),
      plays([1, 1], 'bread-crust', 'chat', 'tell-truth'),
      plays([1, 1], 'run', 'bread-crust', 'tell-truth'),
    ];
    expect(ends.map((p) => currentBeat(p).title)).toEqual(ends.map(() => '依頼達成'));
  });
});
