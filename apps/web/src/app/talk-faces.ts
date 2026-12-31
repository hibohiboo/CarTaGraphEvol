import { FACES } from '../components/face/faces.ts';
import { CARD_ARTS } from '../components/world/arts.ts';
import { scenarios, world } from './data.ts';

const known = world.cards.map(({ id, name }) => [name, CARD_ARTS[id]?.icon] as const);
const companions = scenarios
  .flatMap((s) => Object.values(s.companions ?? {}))
  .map(({ name, face }) => [name, face && FACES[face].icon] as const);

/** 世界観カードの絵と、仲間の顔 */
export const talkFaces: Partial<Record<string, string>> = Object.fromEntries(
  [...companions, ...known].filter(([, icon]) => icon),
);
