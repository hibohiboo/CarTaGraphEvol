import { createContext } from 'react';
import type { Looks } from '../face/looks.ts';

export interface TalkFace {
  icon?: string | undefined;
  looks?: Looks | undefined;
}

/** 話の中の人の名前から、絵を引く。無ければ、名前の1文字めを出す */
export const TalkFaces = createContext<Partial<Record<string, TalkFace>>>({});
