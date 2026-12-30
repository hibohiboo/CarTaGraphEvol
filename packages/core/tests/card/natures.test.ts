import { describe, expect, it } from 'vitest';
import barnJson from '../../../../scenarios/barn.json';
import rainJson from '../../../../scenarios/rain.json';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import type { Keepsake, Kind } from '../../src/card/types.ts';
import { beginParty } from '../../src/game/progress/start.ts';
import type { Play } from '../../src/game/play.ts';
import { checkScenario } from '../../src/scenario/check.ts';
import { leadOf, naturesOf, natureWord } from '../../src/scenario/natures.ts';
import type { Scenario, SceneCard } from '../../src/scenario/types.ts';
import { book, put } from '../cave.ts';

const barn = parseScenario(barnJson);
const rain = parseScenario(rainJson);
const stories = [barn, rain];

const playThrough = (s: Scenario, ids: string[], keepsakes: Keepsake[] = []): Play =>
  ids.reduce(
    (p, id) => put(p, id, [1, 1]),
    beginParty(s, book, [{ name: 'リオ', keepsakes }], stories),
  );
const keptIn = (p: Play) => (p.keepsakes ?? []).map((k) => k.card);
const kept = (...ids: string[]) => keptIn(playThrough(barn, ['take-quest', ...ids]));
const natures = (...ids: string[]) => naturesOf(stories, kept(...ids));
const word = (before: Keepsake[], ...ids: string[]) =>
  natureWord(playThrough(rain, ['take-slime', ...ids], before));
const problems = (change: (c: SceneCard) => SceneCard) => {
  const yard = barn.beats['yard'];
  if (!yard) throw new Error('yard がありません');
  const beats = { ...barn.beats, yard: { ...yard, sceneCards: yard.sceneCards.map(change) } };
  return checkScenario({ ...barn, beats }, book).map((p) => p.rule);
};

describe('性格のタグ（#267）', () => {
  it('分かれ道で選んだ行動のタグが付く', () => {
    expect(natures('hold-broom', 'look-hay', 'pull-red', 'credit-toto')).toEqual([
      'bold',
      'careful',
      'heart',
    ]);
  });
  it('判定に失敗したときの思い出のカードからも、選んだ行動のタグを数える（決定 0066）', () => {
    const yard = barn.beats['yard'];
    if (!yard) throw new Error('yard がありません');
    const kind: Kind = '力わざ';
    const failed = { id: 'failed', name: '失敗', text: '' };
    const sceneCards = yard.sceneCards.map((c) =>
      c.card.id === 'hold-broom'
        ? {
            ...c,
            outcome: {
              ...c.outcome,
              roll: { kind, target: 7, failure: { ...c.outcome, keepsake: [failed] } },
            },
          }
        : c,
    );
    const rolling = { ...barn, beats: { ...barn.beats, yard: { ...yard, sceneCards } } };
    const found = keptIn(playThrough(rolling, ['take-quest', 'hold-broom']));
    expect(found.map((k) => k.id)).toEqual(['failed']);
    expect(naturesOf([rolling], found)).toEqual(['bold']);
  });
  it('手札のカードで進んだときは付かない', () => {
    expect(natures('run', 'run', 'return-crown')).toEqual(['dreamer']);
  });
  it('いちばん片寄った組の多いほうを取り、組の中で同じならあとの、組どうしで同じなら先のほうを取る', () => {
    expect(leadOf([])).toBeUndefined();
    expect(leadOf(['bold', 'bold', 'dreamer'])).toBe('bold');
    expect(leadOf(['bold', 'careful'])).toBe('careful');
    expect(leadOf(['bold', 'head', 'realist'])).toBe('bold');
    expect(leadOf(['bold', 'careful', 'head'])).toBe('head');
  });
  it('2話目の終わりのことばは、1話目のぶんも数えて決まる', () => {
    const bold = kept('hold-broom', 'dive-hay', 'return-crown');
    expect(word(bold, 'sweep-slime', 'climb-shelf', 'tell-truth')).toBe('すぐ、とびだす');
    expect(word([], 'run', 'run', 'tell-truth')).toBe('ちゃんと、みている');
  });
  it('タグが1つも無ければ、ひみつのままになる', () => {
    const done = { ...playThrough(rain, []), beatId: 'done' };
    expect(natureWord(done)).toBe('まだ、ひみつ');
  });
  it('思い出のカードから数えられないタグは、検査に掛かる', () => {
    const dropped = problems((c) =>
      c.nature ? { ...c, outcome: { ...c.outcome, keepsake: [] } } : c,
    );
    expect(dropped).toContain('natures-countable');
    const same = [{ id: 'dragon-stand', name: '仁王立ち', text: '' }];
    const shared = problems((c) =>
      c.card.id === 'go-wide' ? { ...c, outcome: { ...c.outcome, keepsake: same } } : c,
    );
    expect(shared).toContain('natures-countable');
  });
  it('ことばと {ひとこと} は、片方だけだと検査に掛かる', () => {
    const done = rain.beats['done'];
    if (!done) throw new Error('done がありません');
    const alone = { ...rain, beats: { ...rain.beats, done: { ...done, text: ['おわり'] } } };
    expect(checkScenario(alone, book).map((p) => p.rule)).toContain('nature-word-pairs');
  });
});
