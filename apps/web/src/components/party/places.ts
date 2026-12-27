import { type Art, own } from '../credit/credit.ts';
import cards from './cards.svg';
import party from './party.svg';

/** 酒場でもシナリオでも使う、パーティーの顔ぶれを開くカード（#197） */
export const PARTY = { label: 'パーティー', icon: party, credit: own('3人の影絵') } satisfies Art;

/** シナリオの途中で見た冒険者証から、手札に戻るカード（#197） */
export const TO_HAND = { label: '手札に戻る', icon: cards, credit: own('手札') } satisfies Art;
