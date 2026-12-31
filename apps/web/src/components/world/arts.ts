import type { WorldCard } from '@cartagraph/core/world/world.ts';
import { WORLD_KINDS } from '@cartagraph/core/world/world.ts';
import { type Art, own } from '../credit/credit.ts';
import { FACE_LOOKS, type Looks, PLAIN_FACES } from '../face/looks.ts';
import { NEL, NEL_LOOKS, TOTO, TOTO_LOOKS } from './cast.ts';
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
  nel: NEL,
  'nel-mother': { ...PLAIN_FACES.woman, label: 'ネルの母さん' },
  toto: TOTO,
  'toto-father': { ...PLAIN_FACES.man, label: 'トトの父さん' },
  poyo: { label: 'ポヨ', icon: poyo, credit: own('ポヨ') },
};

/**
 * 台詞の「ネル（笑顔）：「…」」で選ぶ、表情ごとの絵（#396）。鍵は、世界観カードの id と、表情の名前。
 * 自分の絵がある人は cast.ts に書く。仮の表情に1つだけ足すなら、{ ...FACE_LOOKS.woman, 笑顔: 自分の絵 } のように書く
 */
export const CARD_LOOKS: Partial<Record<string, Looks>> = {
  nel: NEL_LOOKS,
  'nel-mother': FACE_LOOKS.woman,
  toto: TOTO_LOOKS,
  'toto-father': FACE_LOOKS.man,
};

export const artOf = (card: Pick<WorldCard, 'id' | 'kind'>, arts = CARD_ARTS): Art =>
  arts[card.id] ?? WORLD_ARTS[card.kind];

/** 見出しは、台詞に書く表情の名前にそろえる */
export const looksOf = (card: Pick<WorldCard, 'id'>, looks = CARD_LOOKS): Art[] =>
  Object.entries(looks[card.id] ?? {}).flatMap(([label, art]) => (art ? [{ ...art, label }] : []));
