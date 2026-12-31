import type { PlainFace } from '@cartagraph/core/card/types.ts';
import { type Art, own } from '../credit/credit.ts';
import manPlain from './icons/man/plain.svg';
import manSad from './icons/man/sad.svg';
import manShy from './icons/man/shy.svg';
import manSmile from './icons/man/smile.svg';
import manSurprise from './icons/man/surprise.svg';
import womanPlain from './icons/woman/plain.svg';
import womanSad from './icons/woman/sad.svg';
import womanShy from './icons/woman/shy.svg';
import womanSmile from './icons/woman/smile.svg';
import womanSurprise from './icons/woman/surprise.svg';

/** 表情の名前から絵を引く。名前は、台詞の「ネル（笑顔）」に書くもの */
export type Looks = Partial<Record<string, Art>>;

export const look = (who: string, label: string, icon: string): Art => ({
  label,
  icon,
  credit: own(`${who}の影絵（${label}）`),
});

/** NPC のふつうの顔。遊ぶ人の顔（faces.ts）は、目も口も描かない（#396） */
export const PLAIN_FACES: Record<PlainFace, Art> = {
  man: look('男', 'ふつう', manPlain),
  woman: look('女', 'ふつう', womanPlain),
};

/** 自分だけの絵がまだ無い人の、仮の表情（#396） */
export const FACE_LOOKS: Record<PlainFace, Looks> = {
  man: {
    笑顔: look('男', '笑顔', manSmile),
    驚き: look('男', '驚き', manSurprise),
    しょんぼり: look('男', 'しょんぼり', manSad),
    照れ: look('男', '照れ', manShy),
  },
  woman: {
    笑顔: look('女', '笑顔', womanSmile),
    驚き: look('女', '驚き', womanSurprise),
    しょんぼり: look('女', 'しょんぼり', womanSad),
    照れ: look('女', '照れ', womanShy),
  },
};
