import { describe, expect, it } from 'vitest';
import escortJson from '../../../../../scenarios/escort.json';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import type { Dice } from '../../../src/game/dice.ts';
import type { Play } from '../../../src/game/play.ts';
import { beginPlay } from '../../../src/game/progress/start.ts';
import { flipsOf, trailOf } from '../../../src/game/footprint/trail.ts';
import { checkScenario } from '../../../src/scenario/check.ts';
import { book, character, put } from '../../cave.ts';

const escort = parseScenario(escortJson);
const idOf = (beat: string, name: string): string => {
  const found = escort.beats[beat]?.sceneCards.find((c) => c.card.name === name);
  if (!found) throw new Error(name);
  return found.card.id;
};
const plays = (...steps: [beat: string, name: string, dice?: Dice][]) =>
  steps.reduce(
    (p, [beat, name, dice]) => put(p, idOf(beat, name), dice ?? [6, 6]),
    beginPlay(escort, book, character),
  );
const ACCEPT: [string, string] = ['gate', '護衛を引き受ける'];

const backAt = (play: Play, i: number) => trailOf(play, book)[i]?.field?.[0]?.back?.name;
const cross = (dice: Dice) =>
  backAt(plays(ACCEPT, ['road', '会釈して通り過ぎる'], ['bridge', '橋を渡る', dice]), 2);

describe('場のカードが、出したカードで裏返る（#216）', () => {
  it('シーンに着くと表で置かれ、出したカードの結果で裏返る。裏返さないカードなら表のまま', () => {
    const at = plays(ACCEPT);
    expect(trailOf(at, book).at(-1)?.field).toMatchObject([{ front: { name: '座りこむ剣士' } }]);
    expect(backAt(at, 1)).toBeUndefined();
    const asked = plays(ACCEPT, ['road', 'いっしょに行こうと誘う']);
    expect(backAt(asked, 1)).toBe('カイ');
    expect(flipsOf(asked).map((f) => f.back?.name)).toEqual(['カイ']);
    const passed = plays(ACCEPT, ['road', '会釈して通り過ぎる']);
    expect(backAt(passed, 1)).toBeUndefined();
    expect(flipsOf(passed)).toEqual([]);
  });
  it('判定に失敗したときだけ裏返るカードは、成功なら表のまま', () => {
    expect(cross([1, 1])).toBe('板の割れた橋');
    expect(cross([6, 6])).toBeUndefined();
  });
  it('同じシーンにとどまっても、戻ってきても、裏返したままにする', () => {
    const back = structuredClone(escort);
    const talk = back.beats.gate?.sceneCards.find((c) => c.card.name === '荷を確かめる');
    const pass = back.beats.road?.sceneCards.find((c) => c.card.name === '会釈して通り過ぎる');
    if (!back.beats.gate || !talk || !pass) throw new Error('escort');
    back.beats.gate.field = [{ id: 'cart', name: '荷馬車', text: '' }];
    talk.outcome.flip = [{ id: 'cart', name: '幌の下の荷', text: '' }];
    pass.outcome.to = 'gate';
    const play = [talk.card.id, idOf(...ACCEPT), pass.card.id].reduce(
      (p, id) => put(p, id, [6, 6]),
      beginPlay(back, book, character),
    );
    const names = [0, 1, 2].map((i) => backAt(play, i));
    expect(names).toEqual(['幌の下の荷', undefined, '幌の下の荷']);
  });
  it('そのシーンに無い場のカードを裏返したり、id が重なったりしたら知らせる', () => {
    const rulesOf = (s: typeof escort) => checkScenario(s, book).map((p) => p.rule);
    expect(rulesOf(escort)).toEqual([]);
    const bad = structuredClone(escort);
    const road = bad.beats.road;
    if (!road?.field) throw new Error('road');
    road.field = [...road.field, ...road.field].map((f) => ({ ...f, id: 'other' }));
    expect(rulesOf(bad)).toEqual(['field-id-unique', 'flip-exists']);
  });
});
