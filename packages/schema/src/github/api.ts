import { z } from 'zod';

/**
 * GitHub の REST API の返事の形（#81）。使うところだけを書き、ほかの項目は無視する（z.object。strictObject にしない）。
 * GitHub が項目を足しても、読めなくならないようにするため。
 */

/** Issue（提案の一覧の1件）。state_reason は無いか読めなければ null */
export const issueSummarySchema = z.object({
  number: z.number(),
  title: z.string(),
  html_url: z.string(),
  state: z.enum(['open', 'closed']),
  state_reason: z.string().nullable().catch(null),
});
export type IssueSummary = z.output<typeof issueSummarySchema>;

/** 作った Issue・PR */
export const createdSchema = z.object({ number: z.number(), html_url: z.string() });
export type Created = z.output<typeof createdSchema>;

/** ブランチの先頭（git/ref） */
export const refSchema = z.object({ object: z.object({ sha: z.string() }) });

/** リポジトリのファイル（contents）。content は base64 */
export const fileSchema = z.object({ content: z.string(), sha: z.string() });

/** しくじったときの返事 */
export const errorSchema = z.object({ message: z.string() });

/** 中身を使わない返事（オブジェクトであることだけを見る） */
export const anyObjectSchema = z.object({});

/** 成果物の一覧（actions/artifacts）。1件ずつは artifactSchema で読む */
export const artifactListSchema = z.object({ artifacts: z.unknown() });

/** 成果物（VRT の基準選びに要るところ、#13・#68）。実行の無いもの・id の無いものは読まない */
export const artifactSchema = z.object({
  expired: z.boolean().optional(),
  created_at: z.string().optional(),
  workflow_run: z.object({ id: z.number(), head_branch: z.string().nullable() }),
});
