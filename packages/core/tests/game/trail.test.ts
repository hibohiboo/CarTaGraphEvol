import { describe, expect, it } from 'vitest';
import { beginPlay, playAct, type Play } from '../../src/game/play.ts';
import { trailOf, trailText } from '../../src/game/trail.ts';
import { book, cave, character, put } from '../cave.ts';

/** 受付から広間の戦いまで行き、殴り続けて勝つ */
function fought(): Play {
  let play = beginPlay(cave, book, character);
  for (const id of ['look-mina', 'team-up', 'answer', 'go-cave', 'sneak', 'climb', 'charge']) {
    play = put(play, id, [6, 6]);
  }
  const bash = book.acts.bash;
  if (!bash) throw new Error('bash');
  for (let i = 0; i < 20 && play.battle; i++) play = playAct(play, bash, undefined, () => [6, 6]);
  return play;
}

describe('足跡をシーンごとにまとめる（#106）', () => {
  it('シーンごとに出したカードが並び、戦闘はラウンドに分かれて勝敗がつく', () => {
    const play = fought();
    expect(play.beatId).toBe('fought');
    const trail = trailOf(play, book);
    expect(trail.map((s) => s.title)).toEqual([
      '受付',
      '面接',
      '面接のあと',
      '洞窟の入口',
      '崖下の近道',
      '洞窟の奥',
      '広間の戦い',
      '二人で合格',
    ]);
    expect(trail[0]?.cards.map((c) => c.card.id)).toEqual(['look-mina', 'team-up']);
    expect(trail[1]?.dealt.map((c) => c.id)).toEqual(['light-arrow', 'ask-mina']);
    const battle = trail[6]?.battle;
    if (!battle) throw new Error('battle');
    expect(battle.end).toBe('win');
    const lines = battle.rounds.map((r) => r.lines);
    expect(battle.rounds.map((r) => r.round)).toEqual(lines.map((_, i) => i + 1));
    expect(lines.flat()).not.toContain('戦闘が始まった');
    expect(lines.flat().at(-1)).toBe('戦いに勝った');
    expect(trail.at(-1)?.end).toBe(true);
  });
  it('Issue の本文では、戦闘を「題（Nラウンド・勝ち）」にまとめる', () => {
    const trail = trailOf(fought(), book);
    const rounds = String(trail[6]?.battle?.rounds.length);
    expect(trailText(trail)).toContain(
      `洞窟の奥（頭目に斬りかかる） → 広間の戦い（${rounds}ラウンド・勝ち） → 二人で合格`,
    );
    expect(trailText(trailOf(beginPlay(cave, book, character), book))).toBe('受付');
  });
});
