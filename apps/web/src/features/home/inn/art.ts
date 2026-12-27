import { type Art, own } from '../../../components/credit/credit.ts';
import { PARTY } from '../../../components/party/places.ts';
import board from './icons/board.svg';
import candle from './icons/candle.svg';
import door from './icons/door.svg';
import inn from './icons/inn.svg';
import join from './icons/join.svg';
import ledger from './icons/ledger.svg';
import license from './icons/license.svg';

const jokki = own('ジョッキ');

/**
 * 酒場のカード名とアイコン（#193・#195）。アイコンは依頼の種別（components/kind/kinds.ts）と同じく、
 * 黒い絵に白い線で、地は透けている。差し替えるときは、icons/ のファイルを入れ替え、credit を書き直す
 */
export const INN = {
  inn: { label: '冒険者の酒場', icon: inn, credit: jokki },
  party: PARTY,
  ledger: { label: '宿帳', icon: ledger, credit: own('帳面') },
  board: { label: '掲示板', icon: board, credit: own('掲示板') },
  license: { label: '冒険者証', icon: license, credit: own('冒険者証') },
  join: { label: '新しく登録', icon: join, credit: own('登録用紙') },
  gone: { label: '旅の終わり', icon: candle, credit: own('ろうそく') },
  back: { label: '酒場に戻る', icon: inn, credit: jokki },
  door: { label: '酒場を出る', icon: door, credit: own('扉') },
} satisfies Record<string, Art>;

/** 酒場の手札に持つカード */
export type Place = keyof typeof INN;
