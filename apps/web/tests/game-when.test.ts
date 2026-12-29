import { describe, expect, it } from 'vitest';
import { leaderOf } from '@cartagraph/core/game/party/members.ts';
import { startAs } from '@cartagraph/core/tests/start.ts';
import bookJson from '../../../data/character.json';
import villageJson from '../../../scenarios/village.json';
import { handItems } from '../src/components/hand/hand.tsx';
import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import { messagesOf } from '@cartagraph/core/game/footprint/messages.ts';
import { currentBeat, type Play } from '@cartagraph/core/game/play.ts';
import { playCard } from '@cartagraph/core/game/progress/card.ts';
import { checkScenario } from '@cartagraph/core/scenario/check.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';

const book = parseCharacterBook(bookJson);
const village = () => parseScenario(villageJson);
const character = { name: 'リオ', origin: 'harbor', job: 'swordsman' };

const sceneIds = (play: Play) =>
  handItems(currentBeat(play), [], play.tried, play.held).flatMap((x) =>
    x.type === 'card' && x.group === 'このシーンの行動' ? [x.card.id] : [],
  );
const put = (play: Play, id: string, dice: [number, number] = [6, 6]) => {
  const card: Card | undefined = currentBeat(play).sceneCards.find((c) => c.card.id === id)?.card;
  if (!card) throw new Error(`行動カード ${id} がありません`);
  return playCard(play, card, () => dice);
};
const atSquare = () => put(startAs(village(), character), 'to-square');
const held = (play: Play) => play.held.map((h) => h.card.id);

describe('持っているカードで、出てくる行動カードが変わる（#63）', () => {
  it('村の頼まれごとは、シナリオの検査に通る', () => {
    expect(checkScenario(village(), book)).toEqual([]);
  });
  it('依頼を済ませて礼のカードを手に入れると、広場にその依頼は出ない', () => {
    const square = atSquare();
    expect(sceneIds(square)).toEqual(['to-mill', 'to-hill', 'to-shop', 'to-road']);
    const back = put(put(square, 'to-mill'), 'push-axle');
    expect(back.beatId).toBe('square');
    expect(held(back)).toEqual(['mill-letter']);
    expect(sceneIds(back)).toEqual(['to-hill', 'to-shop', 'to-road']);
  });
  it('has のカードを持っているときだけ出てくる。出すと失って、別のカードを手に入れる', () => {
    expect(sceneIds(put(atSquare(), 'to-shop'))).toEqual(['shop-back']);
    const withLetter = put(put(atSquare(), 'to-mill'), 'push-axle');
    const shop = put(withLetter, 'to-shop');
    expect(sceneIds(shop)).toEqual(['trade-letter', 'shop-back']);
    const traded = put(shop, 'trade-letter');
    expect(held(traded)).toEqual(['lantern']);
    expect(
      messagesOf(traded)
        .filter((m) => m.kind === 'note')
        .map((m) => m.text),
    ).toEqual(['「ランタン」を手に入れた', '「親方の礼状」を失った']);
    // 礼状を失っても、ランタンを持っているので、粉ひきの依頼は出ないまま
    expect(sceneIds(put(traded, 'shop-back'))).toEqual(['to-hill', 'to-shop', 'to-road']);
  });
  it('判定に失敗したときは、手に入らない', () => {
    const failed = put(put(atSquare(), 'to-mill'), 'push-axle', [1, 1]);
    expect(held(failed)).toEqual([]);
    expect(leaderOf(failed.party).hp).toBe(2);
  });
});

describe('シナリオの検査（#63）', () => {
  it('when と lose のカードは、配るか手に入るカードでなければならない', () => {
    const s: Scenario = village();
    const shop = s.beats.shop;
    if (!shop?.sceneCards[0]) throw new Error('shop');
    shop.sceneCards[0].when = { has: ['nothing'] };
    shop.sceneCards[0].outcome.lose = ['ghost'];
    expect(checkScenario(s, book).map((p) => p.rule)).toEqual([
      'when-cards-dealt',
      'when-cards-dealt',
    ]);
  });
  it('when の付いたカードは、先へ進めるカードに数えない', () => {
    const s: Scenario = village();
    const square = s.beats.square;
    if (!square) throw new Error('square');
    square.sceneCards = square.sceneCards.filter((c) => c.when !== undefined);
    expect(checkScenario(s, book).map((p) => p.rule)).toContain('can-advance');
  });
});
