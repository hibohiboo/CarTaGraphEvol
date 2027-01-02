import { isGrower } from '../../src/card/growth.ts';
import { castRoster, newCast, type Campaign } from '../../src/campaign/campaign.ts';
import { checkCampaigns } from '../../src/campaign/check.ts';
import type { Beat, Scenario } from '../../src/scenario/types.ts';
import { beat, book as plain } from '@cartagraph/schema/tests/fixtures.ts';

const book = {
  ...plain,
  growth: { xp: [0], jobs: { f: { learn: 'none' as const, fight: 'hit', levels: [{}] } } },
};

const origin = book.origins[0]?.id ?? '';
const job = book.jobs[0]?.id ?? '';
const city: Campaign = {
  id: 'city',
  name: '街',
  place: 'town',
  party: [
    { name: 'ア', origin, job, face: 'man' },
    { name: 'イ', origin, job, face: 'woman' },
  ],
};
const story: Scenario = {
  id: 's',
  title: '話',
  summary: '',
  kind: 'hunt',
  start: 'a',
  beats: {},
  campaign: 'city',
  party: { min: 2, max: 2 },
};

const told = { text: ['アが笑った。'], from: 'seed' as const };
const onlyWith = (here: string[]) => ({
  card: { id: 'c', name: '', text: '' },
  when: { here },
  outcome: told,
});
const group = (b: Partial<Beat>) => ({
  ...story,
  beats: { a: beat({ title: 'a', group: 'x', ...b }) },
});

const rulesOf = (campaigns: Campaign[], scenarios: Scenario[]) =>
  checkCampaigns({ campaigns, scenarios, book }).map((p) => p.rule);

describe('出来合いのパーティー（#412）', () => {
  it('はじめは全員がパーティーに入り、先頭がリーダーになる', () => {
    const r = newCast(city);
    expect(r.list.map((c) => c.name)).toEqual(['ア', 'イ']);
    expect(r.party).toEqual([0, 1]);
  });

  it('保存した名簿は、顔ぶれが同じなら続きから使い、変わっていたらはじめからにする', () => {
    const r = newCast(city);
    const saved = { ...r, list: r.list.map((c, i) => ({ ...c, id: String(i) })) };
    expect(castRoster(city, saved)).toBe(saved);
    expect(castRoster(city, { list: [], party: [] })).toEqual(r);
    const renamed = { ...city, party: city.party.map((c) => ({ ...c, name: `${c.name}ン` })) };
    expect(castRoster(renamed, saved).list.map((c) => c.name)).toEqual(['アン', 'イン']);
  });

  it('無い職業・無いキャンペーン・合わない人数を見つける', () => {
    expect(rulesOf([city], [story])).toEqual([]);
    const jobless = { ...city, party: city.party.map((c) => ({ ...c, job: 'none' })) };
    expect(rulesOf([jobless], [])).toEqual([
      'campaign-cast-exists',
      'campaign-cast-exists',
      'campaign-cast-grows',
      'campaign-cast-grows',
    ]);
    expect(rulesOf([], [story])).toEqual(['campaign-fits-party']);
    const { party: _, ...alone } = story;
    expect(rulesOf([city], [alone])).toEqual(['campaign-fits-party']);
  });

  it('四人は経験点0から始まり、育ちを持たない前の保存は、はじめからにする（#416）', () => {
    const r = newCast(city);
    expect(r.list.map((c) => isGrower(c) && c.grown.xp)).toEqual([0, 0]);
    const old = {
      ...r,
      list: city.party.map(({ name, origin: o, job: j, face }) => ({
        name,
        origin: o,
        job: j,
        face,
      })),
    };
    expect(castRoster(city, old)).toEqual(r);
  });

  it('経験点は、キャンペーンの話の結末にだけ書く（#416）', () => {
    const end = beat({ title: '終わり', end: true });
    const { campaign: _campaign, ...barn } = story;
    expect(rulesOf([city], [{ ...story, beats: { a: { ...end, xp: 3 } } }])).toEqual([]);
    expect(rulesOf([city], [{ ...story, beats: { a: end } }])).toEqual(['campaign-end-has-xp']);
    expect(rulesOf([city], [{ ...barn, beats: { a: { ...end, xp: 3 } } }])).toEqual([
      'campaign-end-has-xp',
    ]);
  });

  it('組のシーンの語りにパーティーの名前を書く・いない人を here に書くのは、見つける（#419）', () => {
    expect(
      rulesOf([city], [group({ text: ['ア：「イ」'], sceneCards: [onlyWith(['ア'])] })]),
    ).toEqual([]);
    expect(rulesOf([city], [group({ sceneCards: [onlyWith(['ウ'])] })])).toContain('here-in-cast');
    for (const b of [
      { text: ['アがいる。'] },
      { byCard: { lamp: told } },
      { byKind: { 観察: told } },
    ])
      expect(rulesOf([city], [group(b)])).toEqual(['group-narration-no-names']);
  });

  it('組のシーンで、いるとは限らない人の名前は、カードの説明・場のカード・手札の結果でも見つける（#419）', () => {
    const rule = ['group-narration-no-names'];
    expect(rulesOf([city], [group({ sceneCards: [onlyWith(['イ'])] })])).toEqual(rule);
    expect(rulesOf([city], [group({ field: [{ id: 'f', name: 'アの盾', text: '' }] })])).toEqual(
      rule,
    );
    const flip = [{ id: 'f', name: '樽', text: 'アがいる' }];
    const turned = { 観察: { text: [], flip, from: 'seed' as const } };
    expect(rulesOf([city], [group({ byKind: turned })])).toEqual(rule);
    const hand = group({ byCard: { [book.jobs[0]?.cards[0] ?? '']: told } });
    expect(rulesOf([city], [hand])).toEqual(rule);
    const [a] = city.party;
    const alone = { ...city, party: a ? [a, { ...a, name: 'イ', origin: 'x', job: 'y' }] : [] };
    expect(rulesOf([alone], [hand])).not.toContain(rule[0]);
  });

  it('レベルが上がった夜のひとことが、レベルの数に足りない人を見つける（#454）', () => {
    const grown = { ...book, growth: { ...book.growth, xp: [0, 2] } };
    const spoken = { ...city, party: city.party.map((c) => ({ ...c, nights: ['やった'] })) };
    const rules = (c: Campaign) =>
      checkCampaigns({ campaigns: [c], scenarios: [], book: grown }).map((p) => p.rule);
    expect(rules(spoken)).toEqual([]);
    expect(rules(city)).toEqual(['campaign-cast-nights', 'campaign-cast-nights']);
  });
});
