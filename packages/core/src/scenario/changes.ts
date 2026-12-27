import { outcomesOf } from './dealt.ts';
import type { Scenario } from './types.ts';

/**
 * アプリの「シナリオ編集」（#168）で、シナリオに何をしたか：コピーして新しく作ったか、直した・消したシーン、見出し（シナリオ名・ひとこと・依頼の種別・雰囲気）を直したか。
 * PR のボタンと、PR の題・本文はここから作る
 */
export interface Changes {
  /** コピーして新しく作ったなら、元のシナリオの題 */
  copyOf?: string;
  /** 足したシーンと、中身の変わったシーン */
  beats: string[];
  /** 消したシーン */
  removed: string[];
  /** シナリオ名・ひとこと・依頼の種別・雰囲気のどれかを直したか */
  head: boolean;
}

/** 掲示板のカードと貼り紙に出る、シナリオの見出しの欄 */
const HEAD_KEYS = ['title', 'summary', 'kind', 'moods'] as const;

/** 直す前（before）と直したもの（after）を比べる。after の id が違えば、コピーして新しく作ったもの */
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
  };
}

/** PR にするものがあるか */
export const hasChanges = (c: Changes): boolean =>
  c.copyOf !== undefined || c.beats.length > 0 || c.removed.length > 0 || c.head;

/** PR の本文の、見出しつきの id の並び。無ければ何も書かない */
const listOf = (head: string, ids: string[]): string[] =>
  ids.length > 0 ? ['', head, ...ids.map((id) => `- \`${id}\``)] : [];

/** 書いた PR の題と本文 */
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
      ...listOf('直したシーン：', c.beats),
      ...listOf('消したシーン：', c.removed),
    ].join('\n'),
  };
}

/** 新しいシナリオの id として使えるか：英小文字・数字・ハイフンで、まだ無いもの（ファイル名になる） */
export const isNewScenarioId = (ids: string[], id: string): boolean =>
  /^[a-z][a-z0-9-]*$/.test(id) && !ids.includes(id);

/** シナリオをコピーして、新しい id と題を付ける。中身はそのまま。隠した依頼（hidden。#218）のコピーは、隠さない */
export function copyScenario(s: Scenario, id: string, title: string): Scenario {
  const { hidden: _, ...rest } = s;
  return { ...rest, id, title };
}

/** シーンを消す。始まりのシーンは消さない。そのシーンへ行く結果は、そのまま残す（検査が問題として出す） */
export function withoutBeat(s: Scenario, id: string): Scenario {
  if (id === s.start) return s;
  return { ...s, beats: Object.fromEntries(Object.entries(s.beats).filter(([k]) => k !== id)) };
}

/** そのシーンへ行く結果：ほかのシーンの、どのカードか種類の結果か（シーンを消す前に見せる） */
export const leadsTo = (s: Scenario, id: string): string[] =>
  outcomesOf(s)
    .filter((o) => o.beat !== id && o.outcome.to === id)
    .map((o) => `${s.beats[o.beat]?.title ?? o.beat}の${o.label}`);
