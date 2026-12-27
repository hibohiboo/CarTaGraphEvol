import { describe, expect, it } from 'vitest';
import { answers, currentBeat, playCard, startPlay } from '../../src/game/play.ts';
import { card, character, scenario } from '@cartagraph/schema/tests/fixtures.ts';

describe('カードを出す', () => {
  it('種類に応じる結果があれば、その行き先へ進み、足跡に残る', () => {
    const next = playCard(startPlay(scenario(), character), card('push'));
    expect(next.beatId).toBe('b');
    expect(next.last?.outcome.text).toEqual(['押し通った']);
    expect(next.footprints.map((f) => f.card.id)).toEqual(['push']);
  });
  it('カードそのものに応じた結果は、種類より先に効く。行き先が無ければとどまり、そのカードはもう出せない', () => {
    const next = playCard(startPlay(scenario(), character), card('talk'));
    expect(next.beatId).toBe('a');
    expect(next.last?.outcome.text).toEqual(['話した']);
    expect(next.tried).toEqual(['talk']);
  });
  it('どれにも当たらないカードは、何も変わらない（画面では出せない）', () => {
    const next = playCard(startPlay(scenario(), character), card('peek'));
    expect(next.beatId).toBe('a');
    expect(next.last?.outcome.text).toEqual(['それでは、何も変わらなかった。']);
  });
  it('シーンのカードで進むと、出せなかったカードの記録は消える', () => {
    const s = scenario();
    let play = playCard(startPlay(s, character), card('peek'));
    const go = currentBeat(play).sceneCards[0]?.card;
    if (!go) throw new Error('シーンのカードが無い');
    play = playCard(play, go);
    expect(play.beatId).toBe('b');
    expect(play.tried).toEqual([]);
  });
});

// 結果の無い自分のカードは出せない（#37）
const beat = () => currentBeat(startPlay(scenario(), character));

describe('出せるカード', () => {
  it('カードごとの結果・カードの種類ごとの結果があるカードは出せる', () => {
    expect(answers(beat(), card('talk'))).toBe(true);
    expect(answers(beat(), card('push'))).toBe(true);
  });
  it('どの結果にも当たらないカードは出せない', () => {
    expect(answers(beat(), card('peek'))).toBe(false);
  });
});
