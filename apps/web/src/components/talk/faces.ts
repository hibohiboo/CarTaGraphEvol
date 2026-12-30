import { createContext } from 'react';

/** 話の中の人の名前から、絵を引く。無ければ、名前の1文字めを出す */
export const TalkFaces = createContext<Partial<Record<string, string>>>({});
