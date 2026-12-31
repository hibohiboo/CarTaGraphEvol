import type { WorldCard } from '@cartagraph/core/world/world.ts';
import { WORLD_KINDS } from '@cartagraph/core/world/world.ts';
import { type Art, own } from '../credit/credit.ts';
import type { Looks } from '../face/looks.ts';
import { BELL_ARTS, BELL_LOOKS, CAST_FACES, CAST_LOOKS } from './bell-cast.ts';
import {
  FATHER,
  FATHER_LOOKS,
  MOTHER,
  MOTHER_LOOKS,
  NEL,
  NEL_LOOKS,
  TOTO,
  TOTO_LOOKS,
} from './cast.ts';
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
  'nel-mother': MOTHER,
  toto: TOTO,
  'toto-father': FATHER,
  ...CAST_FACES,
  ...BELL_ARTS,
  poyo: { label: 'ポヨ', icon: poyo, credit: own('ポヨ') },
};

/**
 * 台詞の「ネル（笑顔）：「…」」で選ぶ、表情ごとの絵（#396）。鍵は、世界観カードの id と、表情の名前。
 * 絵は cast.ts と bell-cast.ts に書く
 */
export const CARD_LOOKS: Partial<Record<string, Looks>> = {
  nel: NEL_LOOKS,
  'nel-mother': MOTHER_LOOKS,
  toto: TOTO_LOOKS,
  'toto-father': FATHER_LOOKS,
  ...CAST_LOOKS,
  ...BELL_LOOKS,
};

export const artOf = (card: Pick<WorldCard, 'id' | 'kind'>, arts = CARD_ARTS): Art =>
  arts[card.id] ?? WORLD_ARTS[card.kind];

/** 見出しは、台詞に書く表情の名前にそろえる */
export const looksOf = (card: Pick<WorldCard, 'id'>, looks = CARD_LOOKS): Art[] =>
  Object.entries(looks[card.id] ?? {}).flatMap(([label, art]) => (art ? [{ ...art, label }] : []));
