import type { CharacterBook } from '../card/types.ts';
import { fitsParty } from '../game/party/party.ts';
import type { Problem, Rule } from '../scenario/check.ts';
import { SPEECH } from '../scenario/rules/talk-check.ts';
import type { Beat, Scenario } from '../scenario/types.ts';
import type { Campaign } from './campaign.ts';

interface CampaignsWithBook {
  campaigns: Campaign[];
  scenarios: Scenario[];
  book: CharacterBook;
}

const castOf = (s: Scenario, campaigns: Campaign[]): string[] =>
  campaigns.find((c) => c.id === s.campaign)?.party.map((m) => m.name) ?? [];

const isSpeech = (text: string): boolean => SPEECH.test(text);

/** 組のシーンの、だれがいても出る語り。冒険者のカードの結果は、その人がいるときだけ出る */
function narrationIn(
  { group, text, situation = [], sceneCards, byCard, byKind }: Beat,
  book: CharacterBook,
): string[] {
  if (group === undefined) return [];
  const open = sceneCards.filter((c) => !c.when?.here).map((c) => c.outcome);
  const carried = Object.entries(byCard).flatMap(([id, o]) => (book.cards[id] ? [] : [o]));
  const told = [...open, ...carried, ...Object.values(byKind)].flatMap((o) => [
    ...o.text,
    ...(o.roll?.failure.text ?? []),
  ]);
  return [...text, ...situation, ...told].filter((t) => !isSpeech(t));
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
  {
    id: 'campaign-end-has-xp',
    description:
      'キャンペーン（campaign）の話の結末には、経験点（xp）を書く。ほかの話と、結末でないシーンには書かない',
    origin: 416,
    check: ({ scenarios }) =>
      scenarios.flatMap((s) =>
        Object.values(s.beats).flatMap((b) => {
          const need = s.campaign !== undefined && b.end === true;
          if (need === (b.xp !== undefined)) return [];
          return [
            need
              ? `「${s.title}」の結末「${b.title}」に、経験点（xp）がありません`
              : `「${s.title}」の「${b.title}」には、経験点（xp）を書けません`,
          ];
        }),
      ),
  },
  {
    id: 'campaign-cast-grows',
    description: '出来合いのパーティーの職業には、育ち方（growth）がある',
    origin: 416,
    check: ({ campaigns, book }) =>
      campaigns.flatMap((c) =>
        c.party.flatMap(({ name, job }) =>
          book.growth?.jobs[job]
            ? []
            : [`「${c.name}」の${name}の職業 "${job}" に、育ち方（growth）がありません`],
        ),
      ),
  },
  {
    id: 'here-in-cast',
    description:
      '行動カードの when の here には、そのキャンペーンの、出来合いのパーティーの名前を書く。ほかの話には書かない',
    origin: 419,
    check: ({ campaigns, scenarios }) =>
      scenarios.flatMap((s) => {
        const cast = castOf(s, campaigns);
        return Object.values(s.beats).flatMap((b) =>
          b.sceneCards
            .flatMap((c) => c.when?.here ?? [])
            .filter((name) => !cast.includes(name))
            .map(
              (name) =>
                `「${s.title}」の「${b.title}」の here の「${name}」は、パーティーにいません`,
            ),
        );
      }),
  },
  {
    id: 'group-narration-no-names',
    description:
      '組のシーンの語りには、パーティーの人の名前を書かない。だれが来るかは、遊ぶ人が選ぶので、いない人が動いてしまう。台詞と、その人がいるときだけ出るカード（here・その人の手札）の結果には書ける',
    origin: 419,
    check: ({ campaigns, scenarios, book }) =>
      scenarios.flatMap((s) => {
        const cast = castOf(s, campaigns);
        return Object.values(s.beats).flatMap((b) =>
          narrationIn(b, book)
            .filter((t) => cast.some((name) => t.includes(name)))
            .map(
              (t) => `「${s.title}」の「${b.title}」の語りに、パーティーの人の名前があります：${t}`,
            ),
        );
      }),
  },
];

export const checkCampaigns = (target: CampaignsWithBook): Problem[] =>
  campaignRules.flatMap((r) => r.check(target).map((message) => ({ rule: r.id, message })));
