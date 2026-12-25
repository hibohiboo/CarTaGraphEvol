import type { Scenario } from '../scenario/types.ts';
import type { World, WorldCard, WorldLink } from '@cartagraph/schema/game/world.ts';

export type { World, WorldCard, WorldLink } from '@cartagraph/schema/game/world.ts';

/** 札 id に付いているつながりと、その相手の札 */
export const linksOf = (w: World, id: string): { link: WorldLink; other: WorldCard }[] =>
  w.links.flatMap((link) => {
    if (link.from !== id && link.to !== id) return [];
    const other = w.cards.find((c) => c.id === (link.from === id ? link.to : link.from));
    return other ? [{ link, other }] : [];
  });

/** 札 id が出てくる話と、その場面の題。場面の world から数える */
export const appearancesOf = (
  scenarios: Scenario[],
  id: string,
): { id: string; title: string; beats: string[] }[] =>
  scenarios.flatMap((s) => {
    const beats = Object.values(s.beats).flatMap((b) => (b.world?.includes(id) ? [b.title] : []));
    return beats.length > 0 ? [{ id: s.id, title: s.title, beats }] : [];
  });

/** 使われているタグ。書かれた順で、重ねない */
export const tagsOf = (w: World): string[] => [...new Set(w.cards.flatMap((c) => c.tags))];
