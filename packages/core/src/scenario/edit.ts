import { isObject } from '../shape.ts';

/**
 * シナリオの文を、アプリの中で直す（#29）。直せるのはシーンの描写と結果の文だけで、道筋やカードは変えない。
 * 直した結果は、シナリオの JSON を書き換えて PR にする。
 */

/** 文の場所：シナリオの JSON のルートからの道のり（例 ['beats', 'desk', 'text', 0]） */
export type TextPath = (string | number)[];

/** 1か所の直し。before は直す前の文で、main で変わっていないかを確かめるのに使う */
export interface TextEdit {
  path: TextPath;
  before: string;
  after: string;
}

export const pathKey = (path: TextPath): string => path.join('/');

/** シナリオのファイルの場所。ファイル名は id と同じ（tests/scenario-format.test.ts が見張る） */
export const scenarioFile = (id: string): string => `scenarios/${id}.json`;

/** シナリオの JSON の書き方。アプリが書き出す形にそろえる（tests/scenario-format.test.ts が見張る） */
export const formatScenarioJson = (data: unknown): string => `${JSON.stringify(data, null, 2)}\n`;

/** 文の場所かどうか：シーンの描写（beats.*.text.n）、状況（beats.*.situation.n、#50）か、結果の文（…text.n） */
const isTextPath = (path: TextPath): boolean =>
  path[0] === 'beats' &&
  (path.at(-2) === 'text' || (path.length === 4 && path[2] === 'situation')) &&
  typeof path.at(-1) === 'number';

/** 直しを、シナリオの JSON（読んだままのもの）に当てる。元のデータは変えない */
export function applyTextEdits(data: unknown, edits: TextEdit[]): unknown {
  const root: unknown = structuredClone(data);
  for (const e of edits) {
    if (!isTextPath(e.path)) throw new Error(`${pathKey(e.path)} は、直せる文の場所ではありません`);
    if (!e.after.trim()) throw new Error(`空の文にはできません（${pathKey(e.path)}）`);
    const at = e.path
      .slice(0, -1)
      .reduce<unknown>(
        (cur, k) =>
          Array.isArray(cur) ? cur[Number(k)] : isObject(cur) ? cur[String(k)] : undefined,
        root,
      );
    const last = Number(e.path.at(-1));
    if (!Array.isArray(at) || at[last] !== e.before) {
      throw new Error(`「${e.before}」は、main で変わっています。読み込み直してから直してください`);
    }
    at[last] = e.after;
  }
  return root;
}

/** 直しの PR の題と本文 */
export function draftTextPr(title: string, edits: TextEdit[]): { title: string; body: string } {
  const lines = edits.flatMap((e) => [
    `- \`${pathKey(e.path)}\``,
    `  - 前：${e.before}`,
    `  - 後：${e.after}`,
  ]);
  return {
    title: `「${title}」の文を直す（アプリから）`,
    body: ['アプリの「文を直す」から作った PR（#29）。', '', ...lines].join('\n'),
  };
}
