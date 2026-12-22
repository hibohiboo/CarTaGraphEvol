import type { Face } from '@cartagraph/core/card/types.ts';
import { type Art, own } from '../credit/credit.ts';
import hood from './icons/hood.svg';
import man from './icons/man.svg';
import woman from './icons/woman.svg';

/**
 * 冒険者の顔（#193）。1つ1ファイル（icons/）で、正方形の枠に収めて出す（はみ出すところは切る）。
 * 好みの絵に差し替えるときは、icons/ のファイルを入れ替え（形式を変えるなら import も）、credit を書き直す。色の付いた絵でもよい。
 * 顔を足すときは、schema の faceSchema（game/card.ts）に id を足し、ここに絵を書く
 */
export const FACES: Record<Face, Art> = {
  man: { label: '男', icon: man, credit: own('男の影絵') },
  woman: { label: '女', icon: woman, credit: own('女の影絵') },
  hood: { label: 'フード', icon: hood, credit: own('フードの影絵') },
};

const isFace = (k: string): k is Face => k in FACES;

/** 顔の並び（FACES に書いた順） */
export const FACE_IDS: Face[] = Object.keys(FACES).filter(isFace);

/** 顔をまだ選んでいない冒険者（顔を作る前に登録した冒険者など）の顔 */
export const NO_FACE: Face = 'hood';
