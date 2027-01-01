import { describe, expect, it } from 'vitest';
import type { Scenario } from '../../src/scenario/types.ts';
import { scenariosOf, worldCampaigns, worldIn } from '../../src/world/campaign.ts';
import { checkWorld } from '../../src/world/check.ts';
import type { World, WorldCard } from '../../src/world/world.ts';

const card = (id: string, rest: Partial<WorldCard> = {}): WorldCard => ({
  id,
  kind: 'place',
  name: id,
  text: '',
  tags: [],
  ...rest,
});
const world: World = {
  cards: [
    card('village'),
    card('smithy', { in: 'village' }),
    card('nel', { in: 'village' }),
    card('town'),
    card('inn', { in: 'town' }),
    card('host', { in: 'inn' }),
    card('water', { campaign: 'city' }),
    card('magic'),
    card('ways', { campaign: 'common' }),
    card('gate', { in: 'town' }),
  ],
  links: [
    { from: 'nel', to: 'host', text: '知り合い' },
    { from: 'host', to: 'water', text: 'くむ' },
  ],
};
const story = (id: string, seen: string[], campaign?: string): Scenario => ({
  id,
  title: id,
  summary: '',
  kind: 'hunt',
  start: 'a',
  beats: {
    a: { title: '', text: [], byCard: {}, byKind: {}, sceneCards: [], world: seen },
  },
  ...(campaign === undefined ? {} : { campaign }),
});
const stories = [story('barn', ['nel', 'ways', 'town']), story('cellar', ['host'], 'city')];
const campaigns = worldCampaigns([{ id: 'city', name: '街', place: 'town', party: [] }]);
const idsOf = (campaign?: string) =>
  worldIn(world, stories, campaigns, campaign).cards.map((c) => c.id);

describe('世界観を、キャンペーンで絞る（#439）', () => {
  it('登場した話・中にあるもの・入っている先・印から決め、決まらないものは共通にする', () => {
    expect(idsOf('village')).toEqual(['village', 'smithy', 'nel', 'town', 'magic', 'ways']);
    expect(idsOf('city')).toEqual(['town', 'inn', 'host', 'water', 'magic', 'ways', 'gate']);
    expect(idsOf('common')).toEqual(['magic', 'ways']);
    expect(idsOf()).toEqual(world.cards.map((c) => c.id));
  });
  it('印は、登場した話より先に見る', () => {
    const marked = { ...world, cards: [card('host', { campaign: 'village' })] };
    expect(worldIn(marked, stories, campaigns, 'city').cards).toEqual([]);
  });
  it('片方が隠れたつながりは出さない', () => {
    expect(worldIn(world, stories, campaigns, 'city').links.map((l) => l.text)).toEqual(['くむ']);
  });
  it('選べる話も絞る', () => {
    expect(scenariosOf(stories, 'village').map((s) => s.id)).toEqual(['barn']);
    expect(scenariosOf(stories, 'city').map((s) => s.id)).toEqual(['cellar']);
    expect(scenariosOf(stories, undefined)).toEqual(stories);
  });
  it('無いキャンペーンの印と、無い読み始めの場所を見つける', () => {
    const bad = worldCampaigns([{ id: 'sea', name: '海', place: 'port', party: [] }]);
    expect(checkWorld(world, stories, bad).map((p) => p.rule)).toEqual([
      'world-campaign-exists',
      'world-campaign-exists',
    ]);
  });
});
