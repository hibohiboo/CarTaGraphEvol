import { describe, expect, test } from 'vitest';
import { beginParty } from '../../src/game/progress/start.ts';
import type { Play } from '../../src/game/play.ts';
import { endingOf, offersIn } from '../../src/roster/ending.ts';
import { book, cave, character } from '../cave.ts';

const end = Object.keys(cave.beats).find((id) => cave.beats[id]?.end) ?? '';
const feature = { id: 'big', name: '大柄', kind: '力わざ', text: '' } as const;
const rest = { run: 'r1', trail: [], offers: [], grants: [], keepings: [], kept: {} };

const begun = beginParty(cave, book, [
  { ...character, id: 'a' },
  { ...character, name: 'ミオ', id: 'b' },
]);
/** リーダーが亡くなって結末に着いたところ */
const play: Play = {
  ...begun,
  beatId: end,
  party: begun.party.map((m, i) => (i === 0 ? { ...m, fate: { dead: true } } : m)),
  found: [
    { by: 0, feature },
    { by: 1, feature },
  ],
};

describe('結末のまとめ（#358）', () => {
  test('結末に着くまでは無い', () => {
    expect(endingOf(begun, rest)).toBeUndefined();
  });
  test('どのシナリオのどの結末に、だれが着き、だれが亡くなったか', () => {
    expect(endingOf(play, rest)).toMatchObject({
      run: 'r1',
      scenario: cave.id,
      beat: end,
      title: cave.title,
      end: cave.beats[end]?.title,
      members: [{ id: 'a' }, { id: 'b' }],
      deadIds: ['a'],
    });
  });
  test('見つけたカードは、亡くなった人には出さない', () => {
    expect(offersIn(play, book).map((o) => o.by)).toEqual([1]);
  });
});
