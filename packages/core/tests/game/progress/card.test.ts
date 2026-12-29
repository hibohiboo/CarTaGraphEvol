import { lastOf } from '../../../src/game/footprint/footprint.ts';
import { describe, expect, it } from 'vitest';
import { startAs } from '../../start.ts';
import { canAnswer } from '../../../src/game/progress/answer.ts';
import { currentBeat } from '../../../src/game/play.ts';
import { playCard } from '../../../src/game/progress/card.ts';
import { card, character, scenario } from '@cartagraph/schema/tests/fixtures.ts';

describe('カードを出す', () => {
  it('種類に応じる結果があれば、その行き先へ進み、足跡に残る', () => {
    const next = playCard(startAs(scenario(), character), card('push'));
    expect(next.beatId).toBe('b');
    expect(lastOf(next)?.outcome.text).toEqual(['押し通った']);
    expect(next.footprints.flatMap((f) => f.declared ?? [])).toEqual([{ do: 'card', id: 'push' }]);
  });
  it('カードそのものに応じた結果は、種類より先に効く。行き先が無ければとどまり、そのカードはもう出せない', () => {
    const next = playCard(startAs(scenario(), character), card('talk'));
    expect(next.beatId).toBe('a');
    expect(lastOf(next)?.outcome.text).toEqual(['話した']);
    expect(next.tried).toEqual(['talk']);
  });
  it('どれにも当たらないカードは、何も変わらない（画面では出せない）', () => {
    const next = playCard(startAs(scenario(), character), card('peek'));
    expect(next.beatId).toBe('a');
    expect(lastOf(next)?.outcome.text).toEqual(['それでは、何も変わらなかった。']);
  });
  it('行動カードで進むと、出せなかったカードの記録は消える', () => {
    const s = scenario();
    let play = playCard(startAs(s, character), card('peek'));
    const go = currentBeat(play).sceneCards[0]?.card;
    if (!go) throw new Error('行動カードが無い');
    play = playCard(play, go);
    expect(play.beatId).toBe('b');
    expect(play.tried).toEqual([]);
  });
});

const beat = () => currentBeat(startAs(scenario(), character));

describe('出せるカード', () => {
  it('カードごとの結果・カードの種類ごとの結果があるカードは出せる', () => {
    expect(canAnswer(beat(), card('talk'))).toBe(true);
    expect(canAnswer(beat(), card('push'))).toBe(true);
  });
  it('どの結果にも当たらないカードは出せない', () => {
    expect(canAnswer(beat(), card('peek'))).toBe(false);
  });
});
