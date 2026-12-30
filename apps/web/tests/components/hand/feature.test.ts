import { handItems } from '../../../src/components/hand/hand.tsx';
import type { Beat } from '@cartagraph/core/scenario/types.ts';
import type { Card } from '@cartagraph/core/card/types.ts';

const card = (id: string): Card => ({ id, name: id, kind: '話術', text: '' });
const beat: Beat = {
  title: '',
  text: [],
  sceneCards: [
    { card: card('act'), outcome: { text: [], from: 'seed' } },
    { card: card('get'), outcome: { text: [], from: 'seed', grant: ['calm'] } },
  ],
  byCard: {},
  byKind: { 話術: { text: [], from: 'seed' } },
};

describe('手札の、特徴のカード（#376）', () => {
  it('持っている特徴と、特徴をもらう行動だけを、特徴として見せる', () => {
    const items = handItems(
      beat,
      [card('chat'), card('order')],
      [],
      [],
      undefined,
      {},
      [],
      undefined,
      ['order'],
    );
    const shown = items.flatMap((it) =>
      it.type === 'card' && it.feature === 'found' ? [it.card.id] : [],
    );
    expect(shown).toEqual(['get', 'order']);
  });
});
