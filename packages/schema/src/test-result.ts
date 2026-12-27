import { z } from 'zod';

export const testResultSchema = z.object({
  testResults: z.array(
    z.object({
      /** 絶対パス */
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
