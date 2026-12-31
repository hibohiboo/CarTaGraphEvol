import { FACE_LOOKS, PLAIN_FACES } from '../components/face/looks.ts';
import type { TalkFace } from '../components/talk/faces.ts';
import { CARD_ARTS, CARD_LOOKS } from '../components/world/arts.ts';
import { scenarios, world } from './data.ts';

const companions = scenarios
  .flatMap((s) => Object.values(s.companions ?? {}))
  .map(({ name, face }): [string, TalkFace] => [
    name,
    face ? { icon: PLAIN_FACES[face].icon, looks: FACE_LOOKS[face] } : {},
  ]);
const known = world.cards.map(({ id, name }): [string, TalkFace] => [
  name,
  { icon: CARD_ARTS[id]?.icon, looks: CARD_LOOKS[id] },
]);

/** 世界観カードの絵と、仲間の顔 */
export const talkFaces: Partial<Record<string, TalkFace>> = Object.fromEntries([
  ...companions,
  ...known,
]);
