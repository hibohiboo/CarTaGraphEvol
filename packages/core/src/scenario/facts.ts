import { partyLabel, partyRangeOf } from '../game/party.ts';
import type { Scenario } from './types.ts';

/** 貼り紙に「項目：値」で並べる、シナリオの情報（#187） */
export interface Fact {
  label: string;
  value: string;
}

/**
 * シナリオの情報：人数・戦闘・場面数（#187）。どれもシナリオのデータから出すので、作者は書かなくてよい。
 * 場面数は、結末も入れたすべての場面の数。分かれ道があれば、1回で通る数はこれより少ない
 */
export function factsOf(s: Scenario): Fact[] {
  const beats = Object.values(s.beats);
  return [
    { label: '人数', value: partyLabel(partyRangeOf(s)) },
    { label: '戦闘', value: beats.some((b) => b.battle) ? 'あり' : 'なし' },
    { label: '場面数', value: String(beats.length) },
  ];
}
