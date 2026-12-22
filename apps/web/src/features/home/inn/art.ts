import { type Art, own } from '../../../components/credit/credit.ts';
import board from './icons/board.svg';
import door from './icons/door.svg';
import inn from './icons/inn.svg';
import join from './icons/join.svg';
import ledger from './icons/ledger.svg';
import license from './icons/license.svg';
import party from './icons/party.svg';

const jokki = own('ジョッキ');

/**
 * 酒場の札の名前とアイコン（#193・#195）。アイコンは依頼の種別（components/kind/kinds.ts）と同じく、
 * 黒い絵に白い線で、地は透けている。差し替えるときは、icons/ のファイルを入れ替え、credit を書き直す
 */
export const INN = {
  inn: { label: '冒険者の酒場', icon: inn, credit: jokki },
  party: { label: 'パーティー', icon: party, credit: own('3人の影絵') },
  ledger: { label: '宿帳', icon: ledger, credit: own('帳面') },
  board: { label: '掲示板', icon: board, credit: own('掲示板') },
  license: { label: '冒険者証', icon: license, credit: own('冒険者証') },
  join: { label: '新しく登録', icon: join, credit: own('登録用紙') },
  back: { label: '酒場に戻る', icon: inn, credit: jokki },
  door: { label: '酒場を出る', icon: door, credit: own('扉') },
} satisfies Record<string, Art>;

/** 酒場の手札に持つ札 */
export type Place = keyof typeof INN;
