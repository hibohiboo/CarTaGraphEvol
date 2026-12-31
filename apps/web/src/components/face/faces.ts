import { isChild } from '@cartagraph/core/card/character.ts';
import type { CastFace, Character, Face, PlainFace } from '@cartagraph/core/card/types.ts';
import { type Art, own } from '../credit/credit.ts';
import { CAST_FACES } from '../world/bell-cast.ts';
import boy from './icons/boy.webp';
import girl from './icons/girl.webp';
import { PLAIN_FACES } from './looks.ts';

/**
 * 遊ぶ人の顔。はじめは子供なので、少年と少女の影絵にする（#405）。
 * 好みの絵に差し替えるときは、icons/ のファイルを入れ替え（形式を変えるなら import も）、credit を書き直す。
 * 顔を足すときは、schema の plainFaceSchema（game/card.ts）に id を足し、ここに絵を書く
 */
export const FACES: Record<PlainFace, Art> = {
  man: { label: '男', icon: boy, credit: own('少年の影絵') },
  woman: { label: '女', icon: girl, credit: own('少女の影絵') },
};

/** 並べた順に選べる */
export type FaceArts = Partial<Record<Face, Art>>;

const isCastFace = (k: string): k is CastFace => k in CAST_FACES;

/** その人の絵があれば、いちばん先に選べる（#414） */
function castArtOf({ name }: Character): FaceArts {
  const id = Object.keys(CAST_FACES)
    .filter(isCastFace)
    .find((k) => CAST_FACES[k].label === name);
  return id ? { [id]: CAST_FACES[id] } : {};
}

/** 少年と少女の影絵は、子供だけに使う（#405・#412） */
export const faceArtsOf = (who: Character): FaceArts =>
  isChild(who) ? FACES : { ...castArtOf(who), ...PLAIN_FACES };

export const faceArtOf = (who: Character): Art | undefined => who.face && faceArtsOf(who)[who.face];

const isPlainFace = (k: string): k is PlainFace => k in FACES;

export const FACE_IDS: PlainFace[] = Object.keys(FACES).filter(isPlainFace);

export const facesIn = (arts: FaceArts): { id: Face; label: string; art: Art }[] =>
  Object.keys(arts).flatMap((id) => {
    const face = isPlainFace(id) || isCastFace(id) ? id : undefined;
    const art = face && arts[face];
    return art ? [{ id: face, label: isPlainFace(face) ? FACES[face].label : art.label, art }] : [];
  });

export const FACE_ERROR = '顔を選んでください';
