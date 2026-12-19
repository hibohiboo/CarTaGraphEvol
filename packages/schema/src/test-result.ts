import { z } from 'zod';

/**
 * vitest の JSON の結果（--reporter=json）のうち、読むところだけ（#155）。
 * 敵対的テストのいまの失敗を、PR のコメントに並べるのに使う
 */
export const testResultSchema = z.object({
  testResults: z.array(
    z.object({
      /** テストのファイル（絶対パス） */
      name: z.string(),
      assertionResults: z.array(
        z.object({
          ancestorTitles: z.array(z.string()),
          title: z.string(),
          status: z.string(),
        }),
      ),
    }),
  ),
});
export type TestResult = z.output<typeof testResultSchema>;
