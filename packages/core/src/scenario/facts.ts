import { partyLabel, partyRangeOf } from '../game/party/party.ts';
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

const hasBattle = (s: Scenario): boolean => Object.values(s.beats).some((b) => b.battle);

/** 傷つく結果があれば、倒れたときの行き先（limit）も必ずある（検査 limit-needs-hurt） */
export const usesHp = (s: Scenario): boolean => s.limit !== undefined || hasBattle(s);

export function factsOf(s: Scenario, counted = false): Fact[] {
  const beats = Object.values(s.beats);
  const count = beats.length - griefBeats(s).size;
  const length = lengthOf(count);
  return [
    { label: '人数', value: partyLabel(partyRangeOf(s)) },
    { label: '戦闘', value: hasBattle(s) ? 'あり' : 'なし' },
    { label: '長さ', value: counted ? `${length}（${String(count)}シーン）` : length },
  ];
}

/** 前の話から順に並べる */
export function campaignIn(all: Scenario[]): Scenario[] {
  const after = (id: string | undefined): Scenario[] =>
    all.filter((s) => !s.hidden && s.follows === id).flatMap((s) => [s, ...after(s.id)]);
  return after(undefined);
}

/** その話だけを遊ぶページ。アプリと、プレビューのコメントが使う（#368） */
export const tryHash = (id: string): string => `#/try/${id}`;
