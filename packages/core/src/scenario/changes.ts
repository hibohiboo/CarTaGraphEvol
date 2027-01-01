import { outcomesOf } from './dealt.ts';
import type { Scenario } from './types.ts';

export interface Changes {
  copyOf?: string;
  beats: string[];
  removed: string[];
  head: boolean;
  /** GM 向けの概要と背景を直したときだけ */
  gm?: true;
}

const HEAD_KEYS = ['title', 'summary', 'kind', 'moods'] as const;

export function changesOf(before: Scenario, after: Scenario): Changes {
  const beats = Object.keys(after.beats).filter(
    (id) => JSON.stringify(before.beats[id]) !== JSON.stringify(after.beats[id]),
  );
  const removed = Object.keys(before.beats).filter((id) => !(id in after.beats));
  const head = HEAD_KEYS.some((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]));
  return {
    ...(before.id === after.id ? {} : { copyOf: before.title }),
    beats,
    removed,
    head,
    ...(JSON.stringify(before.gm) === JSON.stringify(after.gm) ? {} : { gm: true as const }),
  };
}

export const hasChanges = (c: Changes): boolean =>
  c.copyOf !== undefined || c.beats.length > 0 || c.removed.length > 0 || c.head || c.gm === true;

const headedList = (head: string, ids: string[]): string[] =>
  ids.length > 0 ? ['', head, ...ids.map((id) => `- \`${id}\``)] : [];

export function draftScenarioPr(title: string, c: Changes): { title: string; body: string } {
  return {
    title:
      c.copyOf === undefined
        ? `「${title}」を直す（アプリの「シナリオ編集」から）`
        : `「${title}」を「${c.copyOf}」のコピーから作る（アプリの「シナリオ編集」から）`,
    body: [
      'アプリの「シナリオ編集」から作った PR（#168）。',
      ...(c.head && c.copyOf === undefined
        ? ['', 'シナリオ名・ひとこと・依頼の種別・雰囲気のどれかを直した。']
        : []),
      ...(c.gm && c.copyOf === undefined ? ['', 'GM 向けの概要か背景を直した。'] : []),
      ...headedList('直したシーン：', c.beats),
      ...headedList('消したシーン：', c.removed),
    ].join('\n'),
  };
}

/** シナリオの id は、ファイル名になる */
export const isNewScenarioId = (ids: string[], id: string): boolean =>
  /^[a-z][a-z0-9-]*$/.test(id) && !ids.includes(id);

export function copyScenario(s: Scenario, id: string, title: string): Scenario {
  const { hidden: _, ...rest } = s;
  return { ...rest, id, title };
}

/** そのシーンへ行く結果は残す。検査が問題として知らせる */
export function withoutBeat(s: Scenario, id: string): Scenario {
  if (id === s.start) return s;
  return { ...s, beats: Object.fromEntries(Object.entries(s.beats).filter(([k]) => k !== id)) };
}

export const outcomesLeadingTo = (s: Scenario, id: string): string[] =>
  outcomesOf(s)
    .filter((o) => o.beat !== id && o.outcome.to === id)
    .map((o) => `${s.beats[o.beat]?.title ?? o.beat}の${o.label}`);
