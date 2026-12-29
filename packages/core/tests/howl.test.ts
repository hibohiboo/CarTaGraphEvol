import { describe, expect, it } from 'vitest';
import howlJson from '../../../scenarios/howl.json';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { currentBeat } from '../src/game/play.ts';
import { beginPlay } from '../src/game/progress/start.ts';
import { checkScenario } from '../src/scenario/check.ts';
import { outcomesOf } from '../src/scenario/dealt.ts';
import { book, put } from './cave.ts';

const howl = parseScenario(howlJson);
const naturesAt = (beat: string) =>
  howl.beats[beat]?.sceneCards.flatMap((c) => (c.nature && !c.when ? [c.nature] : [])).toSorted();
const atCub = (birth: string) =>
  ['take-howl', 'sit-toto'].reduce(
    (p, id) => put(p, id),
    beginPlay(howl, book, { name: 'リオ', birth }),
  );
const memory = (birth: string) =>
  put(atCub(birth), 'bounce-cub', [3, 3]).keepsakes?.at(-1)?.card.id;

describe('3話目「狼の遠ぼえ」（#364）', () => {
  it('検査に通り、2話目の続きになっている', () => {
    expect(checkScenario(howl, book)).toEqual([]);
    expect(howl.follows).toBe('rain');
  });
  it('だれも傷つかず、戦闘も、見つかる特徴も無い', () => {
    expect(outcomesOf(howl).filter((o) => o.outcome.hurt ?? o.outcome.feature)).toEqual([]);
    expect(Object.values(howl.beats).filter((b) => b.battle)).toEqual([]);
  });
  it('分かれ道の行動に、筋書きどおりの性格のタグが付いている', () => {
    expect(naturesAt('wall')).toEqual(['dreamer', 'head', 'heart']);
    expect(naturesAt('cub')).toEqual(['bold', 'careful', 'head', 'heart']);
    expect(naturesAt('hunter')).toEqual(['dreamer', 'heart', 'realist']);
  });
  it('農家の生まれにだけ、専用の行動カードが出る', () => {
    const cards = Object.values(howl.beats).flatMap((b) => b.sceneCards.filter((c) => c.when));
    expect(cards.map((c) => [c.card.id, c.when])).toEqual([['fog-way', { has: ['born-farmer'] }]]);
  });
  it('判定は「ポヨをはねさせる」だけで、羊飼いの生まれは当たりやすい', () => {
    const rolls = outcomesOf(howl).filter((o) => o.outcome.roll);
    expect(rolls).toHaveLength(1);
    expect(memory('born-shepherd')).toBe('howl-bounce');
    expect(memory('born-hunter')).toBe('howl-clang');
  });
  it('ポヨがどちらへはねても、結末に着く', () => {
    for (const dice of [
      [6, 6],
      [1, 1],
    ] satisfies [number, number][]) {
      const play = put(put(atCub('born-shop'), 'bounce-cub', dice), 'report-howl');
      expect(currentBeat(play).title).toBe('依頼達成');
    }
  });
});
