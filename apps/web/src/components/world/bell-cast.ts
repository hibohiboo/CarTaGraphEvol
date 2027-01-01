import type { CastFace } from '@cartagraph/core/card/types.ts';
import { type Art, own } from '../credit/credit.ts';
import type { Looks } from '../face/looks.ts';
import { looks, plain } from './cast.ts';
import giantRat from './icons/giant-rat.webp';
import butlerPlain from './icons/butler/plain.webp';
import innkeeperPlain from './icons/innkeeper/plain.webp';
import lanternManPlain from './icons/lantern-man/plain.webp';
import ritaPlain from './icons/rita/plain.webp';
import garethAnger from './icons/gareth/anger.webp';
import garethPlain from './icons/gareth/plain.webp';
import garethSad from './icons/gareth/sad.webp';
import garethShy from './icons/gareth/shy.webp';
import garethSmile from './icons/gareth/smile.webp';
import garethSurprise from './icons/gareth/surprise.webp';
import senaAnger from './icons/sena/anger.webp';
import senaPlain from './icons/sena/plain.webp';
import senaSad from './icons/sena/sad.webp';
import senaShy from './icons/sena/shy.webp';
import senaSmile from './icons/sena/smile.webp';
import senaSurprise from './icons/sena/surprise.webp';
import nicoAnger from './icons/nico/anger.webp';
import nicoPlain from './icons/nico/plain.webp';
import nicoSad from './icons/nico/sad.webp';
import nicoShy from './icons/nico/shy.webp';
import nicoSmile from './icons/nico/smile.webp';
import nicoSurprise from './icons/nico/surprise.webp';
import irisAnger from './icons/iris/anger.webp';
import irisPlain from './icons/iris/plain.webp';
import irisSad from './icons/iris/sad.webp';
import irisShy from './icons/iris/shy.webp';
import irisSmile from './icons/iris/smile.webp';
import irisSurprise from './icons/iris/surprise.webp';
import irisThinking from './icons/iris/thinking.webp';

/** 街の人と、モンスター（#429） */
export const BELL_ARTS: Partial<Record<string, Art>> = {
  innkeeper: plain('酒場の主人', innkeeperPlain),
  rita: plain('リタ', ritaPlain),
  butler: plain('執事', butlerPlain),
  'lantern-man': plain('ランプの老人', lanternManPlain),
  'giant-rat': { label: '大ねずみ', icon: giantRat, credit: own('大ねずみ') },
};

/** 人は、表情の絵がまだ無くても書く。無いと、台詞の横の丸に、物の絵のように小さく出る */
export const BELL_LOOKS: Partial<Record<string, Looks>> = {
  innkeeper: {},
  rita: {},
  butler: {},
  'lantern-man': {},
};

/** ベルハイムの四人（#414）。冒険者証の「顔を変える」でも、この絵を選べる。名前は、その人の名前にそろえる */
export const CAST_FACES: Record<CastFace, Art> = {
  gareth: plain('ガレス', garethPlain),
  sena: plain('セナ', senaPlain),
  nico: plain('ニコ', nicoPlain),
  iris: plain('イリス', irisPlain),
};

export const CAST_LOOKS: Record<CastFace, Looks> = {
  gareth: looks(CAST_FACES.gareth.label, {
    笑顔: garethSmile,
    驚き: garethSurprise,
    しょんぼり: garethSad,
    照れ: garethShy,
    怒り: garethAnger,
  }),
  sena: looks(CAST_FACES.sena.label, {
    笑顔: senaSmile,
    驚き: senaSurprise,
    しょんぼり: senaSad,
    照れ: senaShy,
    怒り: senaAnger,
  }),
  nico: looks(CAST_FACES.nico.label, {
    笑顔: nicoSmile,
    驚き: nicoSurprise,
    しょんぼり: nicoSad,
    照れ: nicoShy,
    怒り: nicoAnger,
  }),
  iris: looks(CAST_FACES.iris.label, {
    笑顔: irisSmile,
    驚き: irisSurprise,
    しょんぼり: irisSad,
    照れ: irisShy,
    怒り: irisAnger,
    考え中: irisThinking,
  }),
};
