import { describe, expect, it } from 'vitest';
import { logOf } from '../../../src/game/footprint/log.ts';
import { beginPlay } from '../../../src/game/progress/start.ts';
import { currentBeat } from '../../../src/game/play.ts';
import { trailOf } from '../../../src/game/footprint/trail.ts';
import { book, cave, character, put } from '../../cave.ts';

/** GM が「シーンを直す」で、もう通った所を変える */
function rewired() {
  let play = beginPlay(cave, book, character);
  for (const id of ['look-mina', 'team-up', 'answer', 'go-cave']) play = put(play, id, [6, 6]);
  const scenario = structuredClone(cave);
  const card = scenario.beats[scenario.start]?.sceneCards.find((c) => c.card.id === 'team-up');
  if (!card) throw new Error('team-up');
  delete card.outcome.to;
  return { ...play, scenario };
}

/** GM が、いまいるシーンで出したカードに、戦闘への行き先を足してから、次のカードを出す */
function wiredToFight() {
  const play = put(beginPlay(cave, book, character), 'look-mina');
  const scenario = structuredClone(cave);
  const card = scenario.beats[scenario.start]?.sceneCards.find((c) => c.card.id === 'look-mina');
  if (!card) throw new Error('look-mina');
  card.outcome.to = 'fight';
  return put({ ...play, scenario }, 'team-up');
}

describe('出したカードに、戦闘への行き先を足す（#340）', () => {
  it('過去ログは、例外にならない', () => {
    expect(() => logOf(wiredToFight())).not.toThrow();
  });
  it('旅路ボードは、例外にならない', () => {
    expect(() => trailOf(wiredToFight(), book)).not.toThrow();
  });
});

describe('遊んでいる途中で、通ったカードの行き先を消す（#340）', () => {
  it('過去ログの終わりは、いまいるシーンのまま', () => {
    const play = rewired();
    expect(logOf(play).at(-1)?.title).toBe(currentBeat(play).title);
  });
  it('旅路ボードの終わりも、いまいるシーンのまま', () => {
    const play = rewired();
    expect(trailOf(play, book).at(-1)?.title).toBe(currentBeat(play).title);
  });
});

describe('通ったシーンの文を直す（#348）', () => {
  it('過去ログには、そのとき読んだ文が残る', () => {
    let play = beginPlay(cave, book, character);
    for (const id of ['look-mina', 'team-up']) play = put(play, id, [6, 6]);
    const before = logOf(play);
    const scenario = structuredClone(cave);
    const beat = scenario.beats[scenario.start];
    if (!beat) throw new Error('start');
    beat.text = ['直した描写'];
    for (const c of beat.sceneCards) c.outcome.text = ['直した結果'];
    expect(logOf({ ...play, scenario })).toEqual(before);
  });
});

describe('カードを出す前に、いまいるシーンの状況を直す（#348）', () => {
  it('過去ログには、直した状況が載る', () => {
    const scenario = structuredClone(cave);
    const beat = scenario.beats[scenario.start];
    if (!beat) throw new Error('start');
    beat.situation = ['直した状況'];
    const play = put({ ...beginPlay(cave, book, character), scenario }, 'look-mina');
    const texts = logOf(play).flatMap((s) => s.lines.map((l) => l.text));
    expect(texts).toContain('直した状況');
    expect(texts).not.toContain(cave.beats[cave.start]?.situation?.[0]);
  });
});

describe('いまいるシーンの題と、結末の印を直す（#340）', () => {
  it.each([
    ['入った直後', []],
    ['カードを出したあと', ['look-mina']],
  ])('%s', (_, ids) => {
    let play = beginPlay(cave, book, character);
    for (const id of ids) play = put(play, id);
    const scenario = structuredClone(cave);
    const beat = scenario.beats[scenario.start];
    if (!beat) throw new Error('start');
    Object.assign(beat, { title: '直した題', end: true });
    play = { ...play, scenario };
    expect(logOf(play).at(-1)?.title).toBe('直した題');
    expect(trailOf(play, book).at(-1)).toMatchObject({ title: '直した題', end: true });
  });
});

describe('遊び始めのシーンを、カードを出す前に戦闘へ直す（#340）', () => {
  it('過去ログも旅路ボードも、例外にならない', () => {
    const scenario = structuredClone(cave);
    const [first, fight] = [scenario.beats[scenario.start], cave.beats.fight];
    if (!first || !fight?.battle) throw new Error('fight');
    first.battle = fight.battle;
    const play = put({ ...beginPlay(cave, book, character), scenario }, 'look-mina');
    expect(() => logOf(play)).not.toThrow();
    expect(() => trailOf(play, book)).not.toThrow();
  });
});
