import type { CastFace } from '@cartagraph/core/card/types.ts';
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
import motherAnger from './icons/nel-mother/anger.webp';
import motherPlain from './icons/nel-mother/plain.webp';
import motherSad from './icons/nel-mother/sad.webp';
import motherShy from './icons/nel-mother/shy.webp';
import motherSmile from './icons/nel-mother/smile.webp';
import motherSurprise from './icons/nel-mother/surprise.webp';
import fatherAnger from './icons/toto-father/anger.webp';
import fatherPlain from './icons/toto-father/plain.webp';
import fatherSad from './icons/toto-father/sad.webp';
import fatherShy from './icons/toto-father/shy.webp';
import fatherSmile from './icons/toto-father/smile.webp';
import fatherSurprise from './icons/toto-father/surprise.webp';
import garethPlain from './icons/gareth/plain.webp';
import irisPlain from './icons/iris/plain.webp';
import nicoPlain from './icons/nico/plain.webp';
import senaPlain from './icons/sena/plain.webp';

const plain = (who: string, icon: string): Art => ({ ...look(who, 'ふつう', icon), label: who });

const looks = (who: string, icons: Record<string, string>): Looks =>
  Object.fromEntries(Object.entries(icons).map(([label, icon]) => [label, look(who, label, icon)]));

/** ネルとトト（#403）と、その親たち（#405）の絵。顔は描かず、しぐさで見せる */
export const NEL = plain('ネル', nelPlain);
export const NEL_LOOKS = looks('ネル', {
  笑顔: nelSmile,
  驚き: nelSurprise,
  しょんぼり: nelSad,
  照れ: nelShy,
  怒り: nelAnger,
  考え中: nelThinking,
  焦り: nelPanic,
  寝ぼけ: nelSleepy,
  // 1話目で、落としたリボンが返ってくるまで
  リボンなし: nelBarePlain,
  リボンなしの笑顔: nelBareSmile,
  リボンなしの驚き: nelBareSurprise,
  リボンなしのしょんぼり: nelBareSad,
});
export const TOTO = plain('トト', totoPlain);
export const TOTO_LOOKS = looks('トト', {
  笑顔: totoSmile,
  驚き: totoSurprise,
  しょんぼり: totoSad,
  照れ: totoShy,
  怒り: totoAnger,
  考え中: totoThinking,
  焦り: totoPanic,
});
export const MOTHER = plain('ネルの母さん', motherPlain);
export const MOTHER_LOOKS = looks('ネルの母さん', {
  笑顔: motherSmile,
  驚き: motherSurprise,
  しょんぼり: motherSad,
  照れ: motherShy,
  怒り: motherAnger,
});
export const FATHER = plain('トトの父さん', fatherPlain);
export const FATHER_LOOKS = looks('トトの父さん', {
  笑顔: fatherSmile,
  驚き: fatherSurprise,
  しょんぼり: fatherSad,
  照れ: fatherShy,
  怒り: fatherAnger,
});

/** ベルハイムの四人（#414）。冒険者証の「顔を変える」でも、この絵を選べる。label は、その人の名前にそろえる */
export const CAST_FACES: Record<CastFace, Art> = {
  gareth: plain('ガレス', garethPlain),
  sena: plain('セナ', senaPlain),
  nico: plain('ニコ', nicoPlain),
  iris: plain('イリス', irisPlain),
};

/** 表情の絵が届くまでは、どの表情でも、ふつうの絵を出す（#414） */
const untilDrawn = ({ label, icon }: Art): Looks =>
  looks(
    label,
    Object.fromEntries(['笑顔', '驚き', 'しょんぼり', '照れ', '怒り'].map((x) => [x, icon])),
  );
export const CAST_LOOKS: Record<CastFace, Looks> = {
  gareth: untilDrawn(CAST_FACES.gareth),
  sena: untilDrawn(CAST_FACES.sena),
  nico: untilDrawn(CAST_FACES.nico),
  iris: untilDrawn(CAST_FACES.iris),
};
