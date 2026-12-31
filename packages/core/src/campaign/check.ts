import type { CharacterBook } from '../card/types.ts';
import { fitsParty } from '../game/party/party.ts';
import type { Problem, Rule } from '../scenario/check.ts';
import type { Scenario } from '../scenario/types.ts';
import type { Campaign } from './campaign.ts';

interface CampaignsWithBook {
  campaigns: Campaign[];
  scenarios: Scenario[];
  book: CharacterBook;
}

export const campaignRules: Rule<CampaignsWithBook>[] = [
  {
    id: 'campaign-cast-exists',
    description: '出来合いのパーティーの生まれと職業は、カードの元データにある',
    origin: 412,
    check: ({ campaigns, book }) =>
      campaigns.flatMap((c) =>
        c.party.flatMap(({ name, origin, job }) => [
          ...(book.origins.some((o) => o.id === origin)
            ? []
            : [`「${c.name}」の${name}の生まれ "${origin}" がありません`]),
          ...(book.jobs.some((j) => j.id === job)
            ? []
            : [`「${c.name}」の${name}の職業 "${job}" がありません`]),
        ]),
      ),
  },
  {
    id: 'campaign-fits-party',
    description:
      'シナリオの campaign は、キャンペーンの一覧にある。人数（party）は、その出来合いのパーティーに合う',
    origin: 412,
    check: ({ campaigns, scenarios }) =>
      scenarios.flatMap((s) => {
        if (s.campaign === undefined) return [];
        const c = campaigns.find((x) => x.id === s.campaign);
        if (!c) return [`「${s.title}」の campaign "${s.campaign}" がありません`];
        return fitsParty(s, c.party.length)
          ? []
          : [`「${s.title}」の人数が、「${c.name}」の${String(c.party.length)}人に合いません`];
      }),
  },
];

export const checkCampaigns = (target: CampaignsWithBook): Problem[] =>
  campaignRules.flatMap((r) => r.check(target).map((message) => ({ rule: r.id, message })));
