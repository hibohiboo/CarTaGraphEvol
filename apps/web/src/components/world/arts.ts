import type { WorldCard } from '@cartagraph/core/world/world.ts';
import { WORLD_KINDS } from '@cartagraph/core/world/world.ts';
import { type Art, own } from '../credit/credit.ts';
import goose from './icons/goose.svg';
import info from './icons/info.svg';
import object from './icons/object.svg';
import person from './icons/person.svg';
import place from './icons/place.svg';

/**
 * 世界観カードの絵（#231）。1つ1ファイル（icons/）で、正方形の枠に収めて出す（はみ出すところは切る）。
 * 好みの絵に差し替えるときは、icons/ のファイルを入れ替え（形式を変えるなら import も）、credit を書き直す。色の付いた絵でもよい
 */
export const WORLD_ARTS: Record<WorldCard['kind'], Art> = {
  place: { label: WORLD_KINDS.place, icon: place, credit: own('道しるべ') },
  person: { label: WORLD_KINDS.person, icon: person, credit: own('人の影絵') },
  object: { label: WORLD_KINDS.object, icon: object, credit: own('宝箱') },
  info: { label: WORLD_KINDS.info, icon: info, credit: own('ふきだし') },
};

/**
 * カードごとの絵。書いていないカードには、上の絵を出す。
 * 付けるときは、icons/ に絵を置いて import し、世界観カードの id（data/world.json）を鍵に書く。
 * 借りた絵なら、credit に作者・利用規約・配布ページを書く
 */
export const CARD_ARTS: Partial<Record<string, Art>> = {
  goose: { label: 'ガチョウの母さん', icon: goose, credit: own('ガチョウ') },
};

export const artOf = (card: Pick<WorldCard, 'id' | 'kind'>, arts = CARD_ARTS): Art =>
  arts[card.id] ?? WORLD_ARTS[card.kind];
