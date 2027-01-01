import type { Campaign } from '@cartagraph/schema/game/campaign.ts';
import type { Scenario } from '../scenario/types.ts';
import { pathTo, type World, type WorldCard } from './world.ts';

/** 世界観を絞るときの、キャンペーン。place は、読み始める場所のカード。無ければ世界全体から */
export type WorldCampaign = Pick<Campaign, 'id' | 'name'> & Partial<Pick<Campaign, 'place'>>;

/** campaign を書かない話（納屋裏の話）の分 */
const VILLAGE: WorldCampaign = { id: 'village', name: '村', place: 'village' };

/** 話に登場しても、どのキャンペーンでも出す印 */
export const COMMON: WorldCampaign = { id: 'common', name: '世界に共通' };

export const worldCampaigns = (campaigns: Campaign[]): WorldCampaign[] => [VILLAGE, ...campaigns];

export const scenariosOf = (scenarios: Scenario[], campaign: string | undefined): Scenario[] =>
  campaign === undefined || campaign === COMMON.id
    ? scenarios
    : scenarios.filter((s) => (s.campaign ?? VILLAGE.id) === campaign);

/** 印があれば、登場した話より先に見る。共通の設定が、話に出たとたん、ほかから消えないように */
const ownCampaigns = (card: WorldCard, scenarios: Scenario[]): string[] =>
  card.campaign === undefined
    ? scenarios.flatMap((s) =>
        Object.values(s.beats).some((b) => b.world?.includes(card.id))
          ? [s.campaign ?? VILLAGE.id]
          : [],
      )
    : [card.campaign];

/** 場所は、中にあるカードの分も入れる。1つも無ければ、入っている先と同じにする */
function campaignsIn(
  w: World,
  scenarios: Scenario[],
  campaigns: WorldCampaign[],
): (card: WorldCard) => string[] {
  const seen = new Map<string, string[]>();
  const add = (id: string, more: string[]) => seen.set(id, [...(seen.get(id) ?? []), ...more]);
  for (const c of w.cards) {
    const own = ownCampaigns(c, scenarios);
    add(c.id, own);
    for (const x of pathTo(w, c.id))
      add(
        x.id,
        own.filter((id) => id !== COMMON.id),
      );
  }
  // 街は村の話にも出るが、街の中のものは街のキャンペーンだけのもの
  const inherited = (outer: WorldCard): string[] => {
    const home = campaigns.find((c) => c.place === outer.id);
    return home ? [home.id] : (seen.get(outer.id) ?? []);
  };
  return (card) =>
    [...pathTo(w, card.id).map(inherited), seen.get(card.id) ?? []].findLast(
      (list) => list.length > 0,
    ) ?? [COMMON.id];
}

/** どのキャンペーンのものとも決まらないカードは、世界に共通の設定として、いつも残す（#439） */
export function worldIn(
  w: World,
  scenarios: Scenario[],
  campaigns: WorldCampaign[],
  campaign: string | undefined,
): World {
  if (campaign === undefined) return w;
  const of = campaignsIn(w, scenarios, campaigns);
  const cards = w.cards.filter((c) => of(c).some((id) => id === campaign || id === COMMON.id));
  const ids = new Set(cards.map((c) => c.id));
  return { cards, links: w.links.filter((l) => ids.has(l.from) && ids.has(l.to)) };
}
