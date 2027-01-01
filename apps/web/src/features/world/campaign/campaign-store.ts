import { COMMON, type WorldCampaign } from '@cartagraph/core/world/campaign.ts';

const KEY = 'cartagraph.worldCampaign';

/** 読んでいるキャンペーンは、次に開いたときも同じことが多い（#439） */
export const loadWorldCampaign = (campaigns: WorldCampaign[]): WorldCampaign | undefined =>
  [...campaigns, COMMON].find((c) => c.id === localStorage.getItem(KEY));

export const saveWorldCampaign = (campaign: WorldCampaign | undefined): void => {
  if (campaign) localStorage.setItem(KEY, campaign.id);
  else localStorage.removeItem(KEY);
};
