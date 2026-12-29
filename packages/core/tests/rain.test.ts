import { describe, expect, it } from 'vitest';
import rainJson from '../../../scenarios/rain.json';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { beginPlay } from '../src/game/progress/start.ts';
import { birthsOf, currentBeat } from '../src/game/play.ts';
import { havingIds, isOpen } from '../src/game/progress/answer.ts';
import { checkScenario } from '../src/scenario/check.ts';
import { outcomesOf } from '../src/scenario/dealt.ts';
import { book, put } from './cave.ts';

const rain = parseScenario(rainJson);
const child = { name: 'リオ' };
const waysOut = (beat: string) =>
  outcomesOf(rain).flatMap((o) => (o.beat === beat && o.outcome.to ? [o.outcome] : []));
const plays = (...ids: string[]) =>
  ['take-slime', ...ids].reduce((p, id) => put(p, id), beginPlay(rain, book, child));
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
  it('台所へ行く前に、だれでも、ポヨとスライムのうわさを読む（#314）', () => {
    const desk = rain.beats['desk']?.text.join('') ?? '';
    for (const word of ['ポヨ', 'はねる', 'スライム', '洞窟', '溶かす'])
      expect(desk).toContain(word);
  });
  it('どの生まれにも、専用の行動カードが1枚ずつある（#314）', () => {
    expect(onlyFor('born-farmer')).toEqual(['卵のように取る']);
    expect(onlyFor('born-hunter')).toEqual(['ぬれた跡をたどる']);
    expect(onlyFor('born-shop')).toEqual(['高いお皿を見分ける']);
    expect(onlyFor('born-herbalist')).toEqual(['窓を開けて日を入れる']);
    expect(onlyFor('born-shepherd')).toEqual(['先頭に声をかける']);
  });
  it('判定が無い（#314）', () => {
    expect(outcomesOf(rain).filter((o) => o.outcome.roll)).toEqual([]);
  });
  it('特徴のカードは見つからず、先へ進む手には思い出のカードが付く（決定 0066）', () => {
    expect(outcomesOf(rain).filter((o) => o.outcome.feature)).toEqual([]);
    for (const beat of ['kitchen', 'shelf', 'report']) {
      expect(waysOut(beat).filter((o) => o.keepsake?.length !== 1)).toEqual([]);
    }
  });
  it('行動カードで進んでも、パンの耳を使っても、結末に着く', () => {
    const ends = [
      plays('sweep-slime', 'climb-shelf', 'tell-truth'),
      plays('lure-slime', 'hug-shelf', 'report-maou'),
      plays('bread-crust', 'chat', 'tell-truth'),
      plays('run', 'bread-crust', 'tell-truth'),
    ];
    expect(ends.map((p) => currentBeat(p).title)).toEqual(ends.map(() => '依頼達成'));
  });
});
