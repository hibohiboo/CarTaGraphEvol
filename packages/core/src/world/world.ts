import type { Beat, Scenario } from '../scenario/types.ts';
import { setOptional } from '../scenario/write.ts';
import type { World, WorldCard, WorldLink } from '@cartagraph/schema/game/world.ts';

export type { World, WorldCard, WorldLink } from '@cartagraph/schema/game/world.ts';

export const linksOf = (w: World, id: string): { link: WorldLink; other: WorldCard }[] =>
  w.links.flatMap((link) => {
    if (link.from !== id && link.to !== id) return [];
    const other = w.cards.find((c) => c.id === (link.from === id ? link.to : link.from));
    return other ? [{ link, other }] : [];
  });

export const appearancesOf = (
  scenarios: Scenario[],
  id: string,
): { id: string; title: string; beats: string[] }[] =>
  scenarios.flatMap((s) => {
    const beats = Object.values(s.beats).flatMap((b) => (b.world?.includes(id) ? [b.title] : []));
    return beats.length > 0 ? [{ id: s.id, title: s.title, beats }] : [];
  });

/** 外して戻せば元と同じになるように、種類ごと・カードプールの順にそろえる */
export function withCast(w: World, beat: Beat, id: string, on: boolean): Beat {
  const rest = (beat.world ?? []).filter((x) => x !== id);
  const chosen = on ? [...rest, id] : rest;
  const order = WORLD_KIND_IDS.flatMap((kind) =>
    w.cards.flatMap((c) => (c.kind === kind ? [c.id] : [])),
  );
  const cast = [
    ...order.filter((x) => chosen.includes(x)),
    ...chosen.filter((x) => !order.includes(x)),
  ];
  return setOptional(beat, 'world', cast.length > 0 ? cast : undefined);
}

export const tagsOf = (w: World): string[] => [...new Set(w.cards.flatMap((c) => c.tags))];

/** 画面には、この順に並べる */
export const WORLD_KINDS: Record<WorldCard['kind'], string> = {
  place: 'ロケーション',
  person: 'NPC',
  object: 'オブジェクト',
  info: '情報',
};

const isKind = (k: string): k is WorldCard['kind'] => k in WORLD_KINDS;
export const WORLD_KIND_IDS: WorldCard['kind'][] = Object.keys(WORLD_KINDS).filter(isKind);

export const PLACE_TAGS: string[] = ['建物', '室内', '屋外', '道', '街'];

export interface PoolFilter {
  kind?: WorldCard['kind'];
  tag?: string;
  story?: string;
}

export const UNUSED = '-';

export function poolOf(
  w: World,
  scenarios: Scenario[],
  { kind, tag, story }: PoolFilter,
): { card: WorldCard; beats: string[] }[] {
  // カードを直して、どのカードにも無くなったタグでは絞らない（0枚のまま、戻せなくなる）
  const live = tag !== undefined && tagsOf(w).includes(tag) ? tag : undefined;
  return w.cards.flatMap((card) => {
    if ((kind && card.kind !== kind) || (live && !card.tags.includes(live))) return [];
    if (!story) return [{ card, beats: [] }];
    const seen = appearancesOf(scenarios, card.id);
    if (story === UNUSED) return seen.length === 0 ? [{ card, beats: [] }] : [];
    return seen.flatMap((s) => (s.id === story ? [{ card, beats: s.beats }] : []));
  });
}

export const storiesOf = (w: World, scenarios: Scenario[]): Scenario[] =>
  scenarios.filter((s) => poolOf(w, scenarios, { story: s.id }).length > 0);
