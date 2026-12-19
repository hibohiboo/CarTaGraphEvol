import { describe, expect, it } from 'vitest';
import { fillText } from '../../src/game/play.ts';
import type { Joined } from '../../src/card/types.ts';
import { book } from '@cartagraph/schema/tests/fixtures.ts';

const kai: Joined = {
  name: 'カイ',
  text: '',
  from: '街道の護衛',
  adventurer: { hp: 5, mp: 0, speed: 7, cards: ['push', 'talk'], acts: ['hit'] },
};

describe('シナリオの仲間から加わった冒険者（#151）', () => {
  it('ほかのシナリオの {生まれ} が、出会ったシナリオの題にならない（「街道の護衛の出」と読めない）', () => {
    expect(fillText('{名前}は、{生まれ}の出であることを話した', book, kai)).not.toContain(
      '街道の護衛の出',
    );
  });
});
