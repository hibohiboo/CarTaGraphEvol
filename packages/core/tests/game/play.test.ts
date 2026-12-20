import { describe, expect, it } from 'vitest';
import { answers, currentBeat, playCard, startPlay } from '../../src/game/play.ts';
import { card, character, scenario } from '@cartagraph/schema/tests/fixtures.ts';

describe('札を出す', () => {
  it('系統に応じる結果があれば、その行き先へ進み、足跡に残る', () => {
    const next = playCard(startPlay(scenario(), character), card('push'));
    expect(next.beatId).toBe('b');
    expect(next.last?.outcome.text).toEqual(['押し通った']);
    expect(next.footprints.map((f) => f.card.id)).toEqual(['push']);
  });
  it('札そのものに応じた結果は、系統より先に効く。行き先が無ければとどまり、その札はもう出せない', () => {
    const next = playCard(startPlay(scenario(), character), card('talk'));
    expect(next.beatId).toBe('a');
    expect(next.last?.outcome.text).toEqual(['話した']);
    expect(next.tried).toEqual(['talk']);
  });
  it('どれにも当たらない札は、何も変わらない（画面では出せない）', () => {
    const next = playCard(startPlay(scenario(), character), card('peek'));
    expect(next.beatId).toBe('a');
    expect(next.last?.outcome.text).toEqual(['それでは、何も変わらなかった。']);
  });
  it('場面の札で進むと、出せなかった札の記録は消える', () => {
    const s = scenario();
    let play = playCard(startPlay(s, character), card('peek'));
    const go = currentBeat(play).sceneCards[0]?.card;
    if (!go) throw new Error('場面の札が無い');
    play = playCard(play, go);
    expect(play.beatId).toBe('b');
    expect(play.tried).toEqual([]);
  });
});

// 結果の無い自分の札は出せない（#37）
const beat = () => currentBeat(startPlay(scenario(), character));

describe('出せる札', () => {
  it('札に応じた結果・系統に応じた結果がある札は出せる', () => {
    expect(answers(beat(), card('talk'))).toBe(true);
    expect(answers(beat(), card('push'))).toBe(true);
  });
  it('どの結果にも当たらない札は出せない', () => {
    expect(answers(beat(), card('peek'))).toBe(false);
  });
});
