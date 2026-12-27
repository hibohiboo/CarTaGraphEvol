import { partyLabel, partyRangeOf } from '../game/party.ts';
import { griefBeats } from './rules/deadly-check.ts';
import type { Scenario } from './types.ts';

export interface Fact {
  label: string;
  value: string;
}

/** 分け目は仮（#187） */
const LENGTHS = [
  { upTo: 6, label: '短め' },
  { upTo: 10, label: 'ふつう' },
];

const lengthOf = (beats: number): string => LENGTHS.find((l) => beats <= l.upTo)?.label ?? '長め';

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
