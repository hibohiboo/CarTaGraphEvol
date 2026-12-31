import type { Face, PlainFace } from '@cartagraph/core/card/types.ts';
import { FACE_LOOKS, PLAIN_FACES } from '../components/face/looks.ts';
import type { TalkFace } from '../components/talk/faces.ts';
import { CAST_FACES, CAST_LOOKS } from '../components/world/bell-cast.ts';
import { CARD_ARTS, CARD_LOOKS } from '../components/world/arts.ts';
import { campaigns, scenarios, world } from './data.ts';

interface Faced {
  name: string;
  face?: Face | undefined;
}

const companions = scenarios.flatMap((s) => Object.values(s.companions ?? {}));
const casts = campaigns.flatMap((c) => c.party);
const isPlain = (face: Face): face is PlainFace => face in PLAIN_FACES;

const talkFaceOf = (face: Face): TalkFace =>
  isPlain(face)
    ? { icon: PLAIN_FACES[face].icon, looks: FACE_LOOKS[face] }
    : { icon: CAST_FACES[face].icon, looks: CAST_LOOKS[face] };

const faceOf = ({ name, face }: Faced): [string, TalkFace] => [name, face ? talkFaceOf(face) : {}];

const known = world.cards.flatMap(({ id, name }): [string, TalkFace][] => {
  const art = CARD_ARTS[id];
  return art ? [[name, { icon: art.icon, looks: CARD_LOOKS[id] }]] : [];
});

type Faces = Partial<Record<string, TalkFace>>;

/** 冒険者証で変えた顔を、台詞にも出す（#412） */
export const talkFacesWith = (party: Faced[]): Faces =>
  Object.fromEntries([...companions.map(faceOf), ...known, ...[...casts, ...party].map(faceOf)]);

/** 同じ名前なら、あとに並べたほうを出す。シナリオの仲間・世界観カード・ベルハイムの四人の順（#412・#414） */
export const talkFaces: Faces = talkFacesWith([]);
