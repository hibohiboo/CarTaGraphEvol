import { testResultSchema } from '@cartagraph/schema/test-result.ts';

/**
 * 敵対的テスト（#155）。落ちてもマージを止めないテストで、ふりかえりのときに書く。
 * 落ちたものを人が見て、直す（通常のテストへ移す）か、見送る（skip にして「見送り（#番号）」を書く）かを決める。
 * ここでは、vitest の JSON の結果から、いまの失敗の一覧を作る。
 */

/** 敵対的テストのファイルか：名前が *.adversarial.test.ts */
export const isAdversarial = (file: string): boolean => file.endsWith('.adversarial.test.ts');

/** 敵対的テストの、いまの結果 */
export interface Summary {
  /** 落ちたテスト：「ファイル ＞ describe ＞ it」 */
  failed: string[];
  passed: number;
  /** 見送ったテスト（skip） */
  skipped: number;
}

/**
 * vitest の JSON の結果を読む。root はリポジトリのルート（ファイルを相対パスで書くため）。
 * 形が違えば undefined
 */
export function summaryOf(json: unknown, root: string): Summary | undefined {
  const r = testResultSchema.safeParse(json);
  if (!r.success) return undefined;
  const tests = r.data.testResults.flatMap((f) =>
    f.assertionResults.map((a) => ({
      name: [f.name.replace(`${root}/`, ''), ...a.ancestorTitles, a.title].join(' ＞ '),
      status: a.status,
    })),
  );
  const count = (s: string) => tests.filter((t) => t.status === s).length;
  return {
    failed: tests.filter((t) => t.status === 'failed').map((t) => t.name),
    passed: count('passed'),
    skipped: tests.filter((t) => t.status === 'skipped' || t.status === 'pending').length,
  };
}

/** PR のコメントに書く、敵対的テストのいまの結果。敵対的テストが1つも無ければ空 */
export function summaryNote(s: Summary | undefined): string[] {
  if (!s || s.failed.length + s.passed + s.skipped === 0) return [];
  const tally = `通った ${String(s.passed)}・見送り ${String(s.skipped)}`;
  if (s.failed.length === 0) {
    return [`**敵対的テストのいまの失敗**：なし（${tally}）`, ''];
  }
  return [
    `**敵対的テストのいまの失敗（${String(s.failed.length)}）**（${tally}。落ちてもマージできる。直すか見送るかを決める）`,
    ...s.failed.map((t) => `- ${t}`),
    '',
  ];
}
