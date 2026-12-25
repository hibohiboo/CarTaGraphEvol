import { z } from 'zod';
import { characterBookSchema } from './game/card.ts';
import { comingListSchema, scenarioSchema } from './game/scenario.ts';
import { worldSchema } from './game/world.ts';

/**
 * エディタで JSON を書くときの補完と誤りの表示に使う JSON Schema（#70）。
 * 書き出しは scripts/json-schema.ts、書き出したものが古くないかは tests/json-schema.test.ts が見る。
 * どのファイルに当てるかは .vscode/settings.json。
 */
export const jsonSchemas = (): Record<string, unknown> => ({
  'scenario.schema.json': z.toJSONSchema(scenarioSchema),
  'character.schema.json': z.toJSONSchema(characterBookSchema),
  'world.schema.json': z.toJSONSchema(worldSchema),
  'coming.schema.json': z.toJSONSchema(comingListSchema),
});

/** 書き出す文字列（字下げ2つ、末尾に改行） */
export const jsonText = (schema: unknown): string => `${JSON.stringify(schema, null, 2)}\n`;
