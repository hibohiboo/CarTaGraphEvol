import { describe, expect, it } from 'vitest';
import { logOf } from '../../../src/game/log/log.ts';
import { beginPlay, currentBeat } from '../../../src/game/play.ts';
import { trailOf } from '../../../src/game/trail.ts';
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

describe('遊んでいる途中で、通ったカードの行き先を消す（#330）', () => {
  it('過去ログの終わりは、いまいるシーンのまま', () => {
    const play = rewired();
    expect(logOf(play, book).at(-1)?.title).toBe(currentBeat(play).title);
  });
  it('旅路ボードの終わりも、いまいるシーンのまま', () => {
    const play = rewired();
    expect(trailOf(play, book).at(-1)?.title).toBe(currentBeat(play).title);
  });
});
