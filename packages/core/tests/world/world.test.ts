import { describe, expect, it } from 'vitest';
import barnJson from '../../../../scenarios/barn.json';
import campaignsJson from '../../../../data/campaigns.json';
import worldJson from '../../../../data/world.json';
import { parseCampaigns } from '@cartagraph/schema/game/campaign.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { parseWorld } from '@cartagraph/schema/game/world.ts';
import { worldCampaigns } from '../../src/world/campaign.ts';
import { checkWorld } from '../../src/world/check.ts';
import { withCard } from '../../src/world/edit.ts';
import { layoutOf, wordsOf } from '../../src/world/layout.ts';
import {
  appearancesOf,
  aroundOf,
  homesFor,
  insideOf,
  linksOf,
  pathTo,
  poolOf,
  startOf,
  storiesOf,
  tagsOf,
  UNUSED,
  withCast,
} from '../../src/world/world.ts';

const world = parseWorld(worldJson);
const campaigns = worldCampaigns(parseCampaigns(campaignsJson));
const barn = parseScenario(barnJson);
const put = (id: string, home: string) => ({
  ...world,
  cards: world.cards.map((c) => (c.id === id ? { ...c, in: home } : c)),
});
const rulesOf = (w: typeof world) => checkWorld(w, [barn], campaigns).map((p) => p.rule);

describe('世界観カード（#221）', () => {
  it('検査に通る', () => {
    expect(checkWorld(world, [barn], campaigns)).toEqual([]);
  });
  it('id の重なり・相手の無いつながり・シーンの書き間違いを見つける', () => {
    const [first] = world.cards;
    if (!first) throw new Error('カードがありません');
    const { id } = first;
    expect(rulesOf({ ...world, cards: [...world.cards, first] })).toEqual(['world-id-unique']);
    const links = [
      { from: id, to: 'nobody', text: '？' },
      { from: id, to: id, text: '自分' },
    ];
    expect(rulesOf({ ...world, links })).toEqual(['world-links-exist', 'world-links-exist']);
    expect(rulesOf({ cards: world.cards.filter((c) => c.id !== 'goose'), links: [] })).toEqual([
      'world-in-beat-exists',
    ]);
  });
  it('どこの中にあるかを、外側から順にたどる。中にあるものも引ける（#269）', () => {
    expect(pathTo(world, 'goose').map((c) => c.id)).toEqual(['village', 'farm', 'yard']);
    expect(pathTo(world, 'poyo')).toEqual([]);
    expect(insideOf(world, 'farm').map((c) => c.id)).toEqual([
      'toto',
      'toto-father',
      'donkey',
      'barn-back',
      'yard',
    ]);
    expect(insideOf(world, undefined).map((c) => c.id)).toEqual(
      expect.arrayContaining(['village', 'forest', 'town', 'poyo']),
    );
  });
  it('村の外側を足しても、村から始める（#284）', () => {
    expect(startOf(world)?.id).toBe('village');
    expect(startOf(put('village', 'town'))?.id).toBe('village');
    expect(startOf({ cards: [], links: [] })).toBeUndefined();
  });
  it('入れられる先に、自分と、自分の中にあるものは並べない', () => {
    const farm = world.cards.find((c) => c.id === 'farm');
    if (!farm) throw new Error('farm がありません');
    const homes = homesFor(world, farm).map((c) => c.id);
    expect(homes).toEqual(expect.arrayContaining(['village', 'inn']));
    for (const id of ['farm', 'yard', 'goose', 'nel', 'poyo']) expect(homes).not.toContain(id);
  });
  it('入っている先が無いか、輪になっていたら見つける', () => {
    expect(rulesOf(put('cave', 'nowhere'))).toEqual(['world-in-exists']);
    expect(rulesOf(put('cave', 'cave'))).toEqual(['world-in-exists']);
    expect(new Set(rulesOf(put('village', 'farm')))).toEqual(new Set(['world-in-exists']));
  });
  it('同じことを2回書いたり、ことばの無いつながりがあったりしたら見つける', () => {
    const [card] = world.cards;
    if (!card) throw new Error('カードがありません');
    const twice = {
      cards: world.cards.map((c) => (c === card ? { ...c, tags: ['農村', '農村'] } : c)),
      links: [...world.links, ...world.links.slice(0, 1)],
    };
    expect(rulesOf(twice)).toEqual(['world-no-repeat', 'world-no-repeat']);
    const silent = [{ from: 'nel', to: 'toto', text: '' }];
    expect(rulesOf({ ...world, links: silent })).toEqual(['world-not-empty']);
  });
  it('つながっているカードは、どちらの端からも引ける', () => {
    expect(linksOf(world, 'goose').map((l) => l.other.name)).toEqual(['ネル', 'トト', '庭']);
    expect(linksOf(world, 'town').map((l) => l.other.name)).toEqual(['村の道']);
  });
  it('図には、まん中のカードと、つながっているカードだけを描く。どのカードも、ことばが隠れない（#269）', () => {
    expect(aroundOf(world, 'poyo').cards.map((c) => c.id)).toEqual([
      'yard',
      'kitchen',
      'hunter-person',
      'forest',
      'poyo',
      'wolf',
    ]);
    for (const { id } of world.cards) {
      const near = aroundOf(world, id);
      const words = wordsOf(near, layoutOf(near), id);
      expect(near.links.filter((l, i) => !words[i] && (l.from === id || l.to === id))).toEqual([]);
    }
  });
  it('登場シナリオを、シーンに書いた id から拾う', () => {
    expect(appearancesOf([barn], 'nel')).toEqual([
      {
        id: 'barn',
        title: barn.title,
        summary: barn.summary,
        beats: ['樽の受付', '報告', '依頼達成'],
      },
    ]);
    expect(appearancesOf([barn], 'town')).toEqual([]);
  });
  it('カードプールを、種類・タグ・シナリオで重ねて絞る（#228）', () => {
    const idsOf = (filter: Parameters<typeof poolOf>[2]) =>
      poolOf(world, [barn], filter).map((c) => c.card.id);
    expect(idsOf({})).toEqual(world.cards.map((c) => c.id));
    expect(idsOf({ kind: 'object', tag: '動物' })).toEqual(['goose', 'donkey']);
    expect(idsOf({ tag: 'もう無いタグ' })).toEqual(idsOf({}));
    expect(idsOf({ story: barn.id, tag: '冒険者ギルド' })).toEqual(['barn-back']);
    expect(poolOf(world, [barn], { story: barn.id })[0]?.beats).toContain('樽の受付');
    const both = new Set([...idsOf({ story: barn.id }), ...idsOf({ story: UNUSED })]);
    expect(both).toEqual(new Set(idsOf({})));
    expect(idsOf({ story: UNUSED })).toContain('town');
    expect(storiesOf(world, [barn, { ...barn, id: 'other', beats: {} }])).toEqual([barn]);
  });
  it('タグは重ねずに並べる', () => {
    expect(tagsOf(world)).toHaveLength(new Set(tagsOf(world)).size);
  });
  it('図は枠に収まり、カードどうしも、つながりのことばも隠れず、いつも同じになる', () => {
    const { spots, height } = layoutOf(world);
    const all = [...spots.entries()];
    expect(all.every(([, { x, y }]) => x >= 0 && x <= 1 && y >= 0 && y <= 1)).toBe(true);
    // 320px の画面での図の横幅（11rem）で、カードは 6×4rem。つながっていれば、ことばの高さ（1rem）も空ける
    const clash = all.flatMap(([from, a], i) =>
      all.slice(i + 1).flatMap(([to, b]) => {
        const link = linksOf(world, from).find((l) => l.other.id === to)?.link;
        const [dx, dy] = [Math.abs(a.x - b.x) * 11, Math.abs(a.y - b.y) * height];
        return dx < 6 + (link?.text.length ?? 0) * 0.7 && dy < (link ? 5 : 4) ? [[from, to]] : [];
      }),
    );
    expect(clash).toEqual([]);
    expect(layoutOf(world)).toEqual(layoutOf(world));
  });
  it('ことばを書き直しても、カードは動かない', () => {
    const links = world.links.map((l) => ({ ...l, text: '' }));
    const next = layoutOf({ ...world, links });
    expect([next.spots, next.height]).toEqual([layoutOf(world).spots, layoutOf(world).height]);
  });
  it('カードが無くても、1枚でも、図を作れる', () => {
    expect(layoutOf({ cards: [], links: [] }).spots.size).toBe(0);
    const one = { cards: world.cards.slice(0, 1), links: [] };
    expect([...layoutOf(one).spots.values()]).toEqual([{ x: 0.5, y: 0.5 }]);
  });
});

describe('シーンに登場するもの（#232）', () => {
  const desk = barn.beats['desk'];
  if (!desk) throw new Error('desk がありません');

  it('足すと、種類ごと・カードプールの順に並ぶ', () => {
    expect(desk.world).toEqual(['barn-back', 'nel', 'toto']);
    expect(withCast(world, desk, 'yard', true).world).toEqual(['barn-back', 'yard', 'nel', 'toto']);
  });
  it('外して戻せば、元と同じになる', () => {
    for (const beat of Object.values(barn.beats)) {
      for (const id of beat.world ?? []) {
        const back = withCast(world, withCast(world, beat, id, false), id, true);
        expect(JSON.stringify(back)).toBe(JSON.stringify(beat));
      }
    }
  });
  it('1枚も無くなれば、項目ごと消える', () => {
    const one = { ...desk, world: ['nel'] };
    expect(withCast(world, one, 'nel', false)).not.toHaveProperty('world');
  });
  it('世界観カードに無い id は、消さずに残す', () => {
    const odd = { ...desk, world: ['gone', 'nel'] };
    expect(withCast(world, odd, 'toto', true).world).toEqual(['nel', 'toto', 'gone']);
  });
});

describe('カードの項目の順（#450）', () => {
  // 読み解く前の JSON を見る。順が違うと、GM が直して元に戻しても「直した」に残る
  it('data/world.json のどのカードも、アプリが書き出す順と同じ', () => {
    const written = world.cards.reduce(withCard, world).cards;
    expect(worldJson.cards.map((c) => Object.keys(c).join())).toEqual(
      written.map((c) => Object.keys(c).join()),
    );
  });
});
