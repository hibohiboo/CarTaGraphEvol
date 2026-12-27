import type { Face } from '@cartagraph/core/card/types.ts';
import { type Art, own } from '../credit/credit.ts';
import hood from './icons/hood.svg';
import man from './icons/man.svg';
import woman from './icons/woman.svg';

/**
 * 好みの絵に差し替えるときは、icons/ のファイルを入れ替え（形式を変えるなら import も）、credit を書き直す。
 * 顔を足すときは、schema の faceSchema（game/card.ts）に id を足し、ここに絵を書く
 */
export const FACES: Record<Face, Art> = {
  man: { label: '男', icon: man, credit: own('男の影絵') },
  woman: { label: '女', icon: woman, credit: own('女の影絵') },
  hood: { label: 'フード', icon: hood, credit: own('フードの影絵') },
};

const isFace = (k: string): k is Face => k in FACES;

export const FACE_IDS: Face[] = Object.keys(FACES).filter(isFace);

/** 顔を作る前に登録した冒険者などは、まだ顔を選んでいない */
export const NO_FACE: Face = 'hood';
