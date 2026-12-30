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
  Object.fromEntries(
    howl.beats[beat]?.sceneCards.flatMap((c) => (c.nature ? [[c.card.id, c.nature]] : [])) ?? [],
  );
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
    expect(naturesAt('wall')).toEqual({
      'fog-way': 'realist',
      'sit-toto': 'heart',
      'relieve-toto': 'dreamer',
      'step-toto': 'head',
    });
    expect(naturesAt('cub')).toEqual({
      'wait-cub': 'heart',
      'carry-cub': 'bold',
      'back-cub': 'careful',
      'bounce-cub': 'head',
      'pick-crumbs': 'head',
    });
    expect(naturesAt('hunter')).toEqual({
      'wait-word': 'heart',
      'draw-place': 'realist',
      'report-howl': 'dreamer',
    });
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
  it('わけを相談しても先へは進まず、そのあと子狼を帰せる', () => {
    const asked = put(atCub('born-shop'), 'ask-why');
    expect(currentBeat(asked).title).toBe('遠ぼえのぬし');
    expect(currentBeat(put(asked, 'wait-cub')).title).toBe('猟師の弓');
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
  it('木の冒険者証と手札で進んでも、思い出のカードを1枚ずつ残して結末に着く', () => {
    const play = ['chase-toto', 'wood-license', 'run', 'wait-word'].reduce(
      (p, id) => put(p, id),
      put(beginPlay(howl, book, { name: 'リオ' }), 'read-howl'),
    );
    expect(currentBeat(play).title).toBe('依頼達成');
    expect(play.keepsakes).toHaveLength(3);
  });
});
