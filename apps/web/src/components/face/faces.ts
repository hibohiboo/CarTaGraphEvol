import { isJoined } from '@cartagraph/core/card/character.ts';
import type { Character, Face } from '@cartagraph/core/card/types.ts';
import { type Art, own } from '../credit/credit.ts';
import boy from './icons/boy.webp';
import girl from './icons/girl.webp';
import { PLAIN_FACES } from './looks.ts';

/**
 * 遊ぶ人の顔。はじめは子供なので、少年と少女の影絵にする（#405）。
 * 好みの絵に差し替えるときは、icons/ のファイルを入れ替え（形式を変えるなら import も）、credit を書き直す。
 * 顔を足すときは、schema の faceSchema（game/card.ts）に id を足し、ここに絵を書く
 */
export const FACES: Record<Face, Art> = {
  man: { label: '男', icon: boy, credit: own('少年の影絵') },
  woman: { label: '女', icon: girl, credit: own('少女の影絵') },
};

/** 途中で加わった仲間は大人なので、少年や少女にしない（#405） */
export const faceArtsOf = (who: Character): Record<Face, Art> =>
  isJoined(who) ? PLAIN_FACES : FACES;

export const faceArtOf = (who: Character): Art | undefined => who.face && faceArtsOf(who)[who.face];

const isFace = (k: string): k is Face => k in FACES;

export const FACE_IDS: Face[] = Object.keys(FACES).filter(isFace);

export const FACE_ERROR = '顔を選んでください';
