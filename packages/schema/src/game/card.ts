import { z } from 'zod';
import { read } from '../read.ts';

/** 札の系統。場面は、出された札の系統か札そのものに応える */
export const KINDS = ['力', '身軽', '知恵', '話術', '観察'] as const;

export const kindSchema = z.enum(KINDS, { error: `${KINDS.join('・')} のどれか` });
export type Kind = z.output<typeof kindSchema>;

export const cardSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  kind: kindSchema,
  text: z.string(),
});
export type Card = z.output<typeof cardSchema>;

/** 生まれ・職業。その札が手札に入る（いまは登録するとき、ランダムに決める。#52） */
export const traitSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  text: z.string(),
  cards: z.array(z.string()),
});
export type Trait = z.output<typeof traitSchema>;

/**
 * 職業（#100）。生まれと同じく札が手札に入り、HP と MP の基本の値を持つ。
 * HP が0になると倒れる。MP は魔法に払う（#99）
 */
export const jobSchema = traitSchema.extend({
  hp: z.int().min(1),
  mp: z.int().min(0),
});
export type Job = z.output<typeof jobSchema>;

/** キャラクターを作るための元データ（data/character.json） */
export const characterBookSchema = z.strictObject({
  cards: z.record(z.string(), cardSchema),
  origins: z.array(traitSchema),
  jobs: z.array(jobSchema),
  /** だれでも持つ札 */
  common: z.array(z.string()),
  /** 「おまかせ」で選ぶ名前の候補（#52） */
  names: z.array(z.string()),
});
export type CharacterBook = z.output<typeof characterBookSchema>;

/** 冒険者。生まれと職業は、その id */
export const characterSchema = z.strictObject({
  name: z.string(),
  origin: z.string(),
  job: z.string(),
});
export type Character = z.output<typeof characterSchema>;

/** キャラクターの元データ（data/character.json）を読む */
export const parseCharacterBook = (data: unknown, where = 'キャラクター'): CharacterBook =>
  read(characterBookSchema, data, where);
