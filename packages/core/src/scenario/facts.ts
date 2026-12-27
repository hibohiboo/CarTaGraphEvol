import { partyLabel, partyRangeOf } from '../game/party.ts';
import { griefBeats } from './rules/deadly-check.ts';
import type { Scenario } from './types.ts';

/** 貼り紙に「項目：値」で並べる、シナリオの情報（#187） */
export interface Fact {
  label: string;
  value: string;
}

/** 長さの目安の分け目（仮）：シーンの数がここまでなら、その言葉。どれも超えたら「長め」 */
const LENGTHS = [
  { upTo: 6, label: '短め' },
  { upTo: 10, label: 'ふつう' },
];

const lengthOf = (beats: number): string => LENGTHS.find((l) => beats <= l.upTo)?.label ?? '長め';

/**
 * シナリオの情報：人数・戦闘・長さ（#187）。どれもシナリオのデータから出すので、作者は書かなくてよい。
 * 長さは、シーンの数（結末も入れる。だれか亡くなったときにだけ着くシーンは除く。#209）から目安の言葉にする。counted なら、作る人向けに数も添える
 */
export function factsOf(s: Scenario, counted = false): Fact[] {
  const beats = Object.values(s.beats);
  const count = beats.length - griefBeats(s).size;
  const length = lengthOf(count);
  return [
    { label: '人数', value: partyLabel(partyRangeOf(s)) },
    { label: '戦闘', value: beats.some((b) => b.battle) ? 'あり' : 'なし' },
    { label: '長さ', value: counted ? `${length}（${String(count)}シーン）` : length },
  ];
}
