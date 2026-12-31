import type { Art } from '../credit/credit.ts';
import { type Looks, look } from '../face/looks.ts';
import nelBarePlain from './icons/nel/bare/plain.webp';
import nelBareSad from './icons/nel/bare/sad.webp';
import nelBareSmile from './icons/nel/bare/smile.webp';
import nelBareSurprise from './icons/nel/bare/surprise.webp';
import nelAnger from './icons/nel/anger.webp';
import nelPanic from './icons/nel/panic.webp';
import nelPlain from './icons/nel/plain.webp';
import nelSad from './icons/nel/sad.webp';
import nelShy from './icons/nel/shy.webp';
import nelSleepy from './icons/nel/sleepy.webp';
import nelSmile from './icons/nel/smile.webp';
import nelSurprise from './icons/nel/surprise.webp';
import nelThinking from './icons/nel/thinking.webp';
import totoAnger from './icons/toto/anger.webp';
import totoPanic from './icons/toto/panic.webp';
import totoPlain from './icons/toto/plain.webp';
import totoSad from './icons/toto/sad.webp';
import totoShy from './icons/toto/shy.webp';
import totoSmile from './icons/toto/smile.webp';
import totoSurprise from './icons/toto/surprise.webp';
import totoThinking from './icons/toto/thinking.webp';

const nel = (label: string, icon: string): Art => look('ネル', label, icon);

const toto = (label: string, icon: string): Art => look('トト', label, icon);

/** ネルとトトの絵（#403）。顔は描かず、しぐさで見せる */
export const NEL: Art = { ...nel('ふつう', nelPlain), label: 'ネル' };
export const NEL_LOOKS: Looks = {
  笑顔: nel('笑顔', nelSmile),
  驚き: nel('驚き', nelSurprise),
  しょんぼり: nel('しょんぼり', nelSad),
  照れ: nel('照れ', nelShy),
  怒り: nel('怒り', nelAnger),
  考え中: nel('考え中', nelThinking),
  焦り: nel('焦り', nelPanic),
  寝ぼけ: nel('寝ぼけ', nelSleepy),
  // 1話目で、落としたリボンが返ってくるまで
  リボンなし: nel('リボンなし', nelBarePlain),
  'リボンなし・笑顔': nel('リボンなし・笑顔', nelBareSmile),
  'リボンなし・驚き': nel('リボンなし・驚き', nelBareSurprise),
  'リボンなし・しょんぼり': nel('リボンなし・しょんぼり', nelBareSad),
};
export const TOTO: Art = { ...toto('ふつう', totoPlain), label: 'トト' };
export const TOTO_LOOKS: Looks = {
  笑顔: toto('笑顔', totoSmile),
  驚き: toto('驚き', totoSurprise),
  しょんぼり: toto('しょんぼり', totoSad),
  照れ: toto('照れ', totoShy),
  怒り: toto('怒り', totoAnger),
  考え中: toto('考え中', totoThinking),
  焦り: toto('焦り', totoPanic),
};
