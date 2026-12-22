import { type Art, own } from '../../../components/credit/credit.ts';
import board from './icons/board.svg';
import ledger from './icons/ledger.svg';

/**
 * 酒場の宿帳と掲示板の名前とアイコン（#193）。依頼の種別（components/kind/kinds.ts）と同じく、黒い絵に白い線で、地は透けている。
 * 差し替えるときは、icons/ のファイルを入れ替え、credit を書き直す
 */
export const INN: Record<'ledger' | 'board', Art> = {
  ledger: { label: '宿帳', icon: ledger, credit: own('帳面') },
  board: { label: '掲示板', icon: board, credit: own('掲示板') },
};
