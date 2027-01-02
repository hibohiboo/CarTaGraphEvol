import { z } from 'zod';
import { read } from '../read.ts';
import { faceSchema } from './card.ts';

/** 出来合いの冒険者。登録も、職業を選ぶこともしない。顔は、はじめの顔で、冒険者証で変えられる */
export const castSchema = z.strictObject({
  name: z.string(),
  origin: z.string(),
  job: z.string(),
  face: faceSchema,
  /** レベルが上がった夜の、ひとこと。先頭がレベル2（#454） */
  nights: z.array(z.string()).optional(),
});
export type Cast = z.output<typeof castSchema>;

/** 出来合いのパーティーで遊ぶキャンペーン（#411）。話は、シナリオの campaign に id を書いて足す */
export const campaignSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  /** 世界観を読み始める場所の、世界観カードの id（#439） */
  place: z.string(),
  /** 先頭がリーダー */
  party: z.array(castSchema).min(1),
});
export type Campaign = z.output<typeof campaignSchema>;

export const campaignListSchema = z.strictObject({ campaigns: z.array(campaignSchema) });

export const parseCampaigns = (data: unknown, where = 'キャンペーン'): Campaign[] =>
  read(campaignListSchema, data, where).campaigns;
