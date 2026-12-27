import { testResultSchema } from '@cartagraph/schema/test-result.ts';

/** 落ちたものを人が見て、直す（通常のテストへ移す）か、見送る（skip にして「見送り（#番号）」を書く）かを決める（#155） */

export const isAdversarial = (file: string): boolean => file.endsWith('.adversarial.test.ts');

export interface Summary {
  /** 「ファイル ＞ describe ＞ it」の形 */
  failed: string[];
  passed: number;
  skipped: number;
}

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
