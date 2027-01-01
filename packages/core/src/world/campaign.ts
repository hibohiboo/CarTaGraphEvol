import type { Campaign } from '@cartagraph/schema/game/campaign.ts';
import type { Scenario } from '../scenario/types.ts';
import { pathTo, type World, type WorldCard } from './world.ts';

/** 世界観を絞るときの、キャンペーン。place は、読み始める場所のカード */
export type WorldCampaign = Pick<Campaign, 'id' | 'name' | 'place'>;

/** campaign を書かない話（納屋裏の話）の分 */
const VILLAGE: WorldCampaign = { id: 'village', name: '村', place: 'village' };

export const worldCampaigns = (campaigns: Campaign[]): WorldCampaign[] => [VILLAGE, ...campaigns];

export const scenariosOf = (scenarios: Scenario[], campaign: string | undefined): Scenario[] =>
  campaign === undefined
    ? scenarios
    : scenarios.filter((s) => (s.campaign ?? VILLAGE.id) === campaign);

/** カードに付けた印と、登場した話から決まる分 */
const ownCampaigns = (card: WorldCard, scenarios: Scenario[]): string[] => [
  ...(card.campaign === undefined ? [] : [card.campaign]),
  ...scenarios.flatMap((s) =>
    Object.values(s.beats).some((b) => b.world?.includes(card.id))
      ? [s.campaign ?? VILLAGE.id]
      : [],
  ),
];

/** 場所は、中にあるカードの分も入れる。1つも無ければ、入っている先と同じにする */
function campaignsIn(w: World, scenarios: Scenario[]): (card: WorldCard) => string[] {
  const seen = new Map<string, string[]>();
  for (const c of w.cards) {
    const own = ownCampaigns(c, scenarios);
    for (const x of [c, ...pathTo(w, c.id)]) seen.set(x.id, [...(seen.get(x.id) ?? []), ...own]);
  }
  return (card) =>
    [...pathTo(w, card.id), card]
      .map((c) => seen.get(c.id) ?? [])
      .findLast((list) => list.length > 0) ?? [];
}

/** どのキャンペーンのものとも決まらないカードは、世界に共通の設定として、いつも残す（#439） */
export function worldIn(w: World, scenarios: Scenario[], campaign: string | undefined): World {
  if (campaign === undefined) return w;
  const of = campaignsIn(w, scenarios);
  const cards = w.cards.filter((c) => {
    const list = of(c);
    return list.length === 0 || list.includes(campaign);
  });
  const ids = new Set(cards.map((c) => c.id));
  return { cards, links: w.links.filter((l) => ids.has(l.from) && ids.has(l.to)) };
}
