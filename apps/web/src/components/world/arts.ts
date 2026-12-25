import type { WorldCard } from '@cartagraph/core/world/world.ts';
import { type Art, own } from '../credit/credit.ts';
import person from './icons/person.svg';
import place from './icons/place.svg';

/**
 * 世界の札の絵（#231）。1つ1ファイル（icons/）で、正方形の枠に収めて出す（はみ出すところは切る）。
 * 好みの絵に差し替えるときは、icons/ のファイルを入れ替え（形式を変えるなら import も）、credit を書き直す。色の付いた絵でもよい
 */
export const WORLD_ARTS: Record<WorldCard['kind'], Art> = {
  place: { label: 'ロケーション', icon: place, credit: own('道しるべ') },
  person: { label: 'NPC', icon: person, credit: own('人の影絵') },
};

/**
 * 札ごとの絵。書いていない札には、上の絵を出す。
 * 付けるときは、icons/ に絵を置いて import し、世界の札の id（data/world.json）を鍵に書く。
 * 例：nel: { label: 'ネル', icon: nel, credit: { name: …, author: …, license: … } }
 */
export const CARD_ARTS: Partial<Record<string, Art>> = {};

export const artOf = (card: Pick<WorldCard, 'id' | 'kind'>, arts = CARD_ARTS): Art =>
  arts[card.id] ?? WORLD_ARTS[card.kind];
