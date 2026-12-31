import type { WorldCard } from '@cartagraph/core/world/world.ts';
import { WORLD_KINDS } from '@cartagraph/core/world/world.ts';
import { type Art, own } from '../credit/credit.ts';
import { FACE_LOOKS, type Looks, PLAIN_FACES } from '../face/looks.ts';
import nelAnger from '../face/icons/nel/anger.webp';
import nelPanic from '../face/icons/nel/panic.webp';
import nelPlain from '../face/icons/nel/plain.webp';
import nelSad from '../face/icons/nel/sad.webp';
import nelShy from '../face/icons/nel/shy.webp';
import nelSleepy from '../face/icons/nel/sleepy.webp';
import nelSmile from '../face/icons/nel/smile.webp';
import nelSurprise from '../face/icons/nel/surprise.webp';
import nelThinking from '../face/icons/nel/thinking.webp';
import totoAnger from '../face/icons/toto/anger.webp';
import totoPanic from '../face/icons/toto/panic.webp';
import totoPlain from '../face/icons/toto/plain.webp';
import totoSad from '../face/icons/toto/sad.webp';
import totoShy from '../face/icons/toto/shy.webp';
import totoSmile from '../face/icons/toto/smile.webp';
import totoSurprise from '../face/icons/toto/surprise.webp';
import totoThinking from '../face/icons/toto/thinking.webp';
import goose from './icons/goose.svg';
import info from './icons/info.svg';
import monster from './icons/monster.svg';
import object from './icons/object.svg';
import person from './icons/person.svg';
import place from './icons/place.svg';
import poyo from './icons/poyo.svg';

/** 好みの絵に差し替えるときは、icons/ のファイルを入れ替え（形式を変えるなら import も）、credit を書き直す */
export const WORLD_ARTS: Record<WorldCard['kind'], Art> = {
  place: { label: WORLD_KINDS.place, icon: place, credit: own('道しるべ') },
  person: { label: WORLD_KINDS.person, icon: person, credit: own('人の影絵') },
  object: { label: WORLD_KINDS.object, icon: object, credit: own('宝箱') },
  monster: { label: WORLD_KINDS.monster, icon: monster, credit: own('暗やみの目') },
  info: { label: WORLD_KINDS.info, icon: info, credit: own('ふきだし') },
};

/**
 * 書いていないカードには、種類の絵を出す。
 * 付けるときは、icons/ に絵を置いて import し、世界観カードの id（data/world.json）を鍵に書く
 */
export const CARD_ARTS: Partial<Record<string, Art>> = {
  goose: { label: 'ガチョウの母さん', icon: goose, credit: own('ガチョウ') },
  nel: { label: 'ネル', icon: nelPlain, credit: own('ネルの影絵（ふつう）') },
  'nel-mother': { ...PLAIN_FACES.woman, label: 'ネルの母さん' },
  toto: { label: 'トト', icon: totoPlain, credit: own('トトの影絵（ふつう）') },
  'toto-father': { ...PLAIN_FACES.man, label: 'トトの父さん' },
  poyo: { label: 'ポヨ', icon: poyo, credit: own('ポヨ') },
};

const look = (who: string, label: string, icon: string): Art => ({
  label,
  icon,
  credit: own(`${who}の影絵（${label}）`),
});

/**
 * 台詞の「ネル（笑顔）：「…」」で選ぶ、表情ごとの絵（#396）。鍵は、世界観カードの id と、表情の名前。
 * 差し替えるときは、{ ...FACE_LOOKS.woman, 笑顔: 自分の絵 } のように書く。名前は自由に足せる
 */
export const CARD_LOOKS: Partial<Record<string, Looks>> = {
  nel: {
    笑顔: look('ネル', '笑顔', nelSmile),
    怒り: look('ネル', '怒り', nelAnger),
    しょんぼり: look('ネル', 'しょんぼり', nelSad),
    驚き: look('ネル', '驚き', nelSurprise),
    考え中: look('ネル', '考え中', nelThinking),
    焦り: look('ネル', '焦り', nelPanic),
    照れ: look('ネル', '照れ', nelShy),
    寝ぼけ: look('ネル', '寝ぼけ', nelSleepy),
  },
  'nel-mother': FACE_LOOKS.woman,
  toto: {
    笑顔: look('トト', '笑顔', totoSmile),
    怒り: look('トト', '怒り', totoAnger),
    しょんぼり: look('トト', 'しょんぼり', totoSad),
    驚き: look('トト', '驚き', totoSurprise),
    考え中: look('トト', '考え中', totoThinking),
    焦り: look('トト', '焦り', totoPanic),
    照れ: look('トト', '照れ', totoShy),
  },
  'toto-father': FACE_LOOKS.man,
};

export const artOf = (card: Pick<WorldCard, 'id' | 'kind'>, arts = CARD_ARTS): Art =>
  arts[card.id] ?? WORLD_ARTS[card.kind];

/** 見出しは、台詞に書く表情の名前にそろえる */
export const looksOf = (card: Pick<WorldCard, 'id'>, looks = CARD_LOOKS): Art[] =>
  Object.entries(looks[card.id] ?? {}).flatMap(([label, art]) => (art ? [{ ...art, label }] : []));
