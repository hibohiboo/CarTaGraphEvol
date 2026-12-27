import { z } from 'zod';

/** 使うところだけを書く。GitHub が項目を足しても読めなくならないように、strictObject にしない（#81） */

/** state_reason は、無いか読めなければ null */
export const issueSummarySchema = z.object({
  number: z.number(),
  title: z.string(),
  html_url: z.string(),
  state: z.enum(['open', 'closed']),
  state_reason: z.string().nullable().catch(null),
});
export type IssueSummary = z.output<typeof issueSummarySchema>;

export const createdSchema = z.object({ number: z.number(), html_url: z.string() });
export type Created = z.output<typeof createdSchema>;

export const refSchema = z.object({ object: z.object({ sha: z.string() }) });

/** content は base64 */
export const fileSchema = z.object({ content: z.string(), sha: z.string() });

export const errorSchema = z.object({ message: z.string() });

export const anyObjectSchema = z.object({});

/** 1件ずつは artifactSchema で読む */
export const artifactListSchema = z.object({ artifacts: z.unknown() });

export const artifactSchema = z.object({
  expired: z.boolean().optional(),
  created_at: z.string().optional(),
  workflow_run: z.object({ id: z.number(), head_branch: z.string().nullable() }),
});
