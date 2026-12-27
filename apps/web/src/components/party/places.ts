import { type Art, own } from '../credit/credit.ts';
import cards from './cards.svg';
import party from './party.svg';

export const PARTY = { label: 'パーティー', icon: party, credit: own('3人の影絵') } satisfies Art;

export const TO_HAND = { label: '手札に戻る', icon: cards, credit: own('手札') } satisfies Art;
