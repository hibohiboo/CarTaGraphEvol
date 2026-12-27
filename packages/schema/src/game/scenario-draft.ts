import { z } from 'zod';
import { scenarioSchema } from './scenario.ts';

export const scenarioDraftSchema = z.object({
  before: scenarioSchema,
  after: scenarioSchema,
  /** PR に送った内容。書き足したあとで PR がマージされたとき、自分の変更だと分かるように残す（#263） */
  sent: z.array(scenarioSchema).default([]),
  /** 編集と、元のシナリオの変更が重なった所。restored は、消したのに残したシーン */
  conflicts: z
    .object({ beats: z.array(z.string()), head: z.boolean(), restored: z.array(z.string()) })
    .default({ beats: [], head: false, restored: [] }),
});
export type ScenarioDraft = z.output<typeof scenarioDraftSchema>;
