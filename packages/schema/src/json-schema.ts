import { z } from 'zod';
import { campaignListSchema } from './game/campaign.ts';
import { characterBookSchema } from './game/card.ts';
import { comingListSchema, scenarioSchema } from './game/scenario.ts';
import { worldSchema } from './game/world.ts';

/** 書き出しは scripts/json-schema.ts、どのファイルに当てるかは .vscode/settings.json */
export const jsonSchemas = (): Record<string, unknown> => ({
  'scenario.schema.json': z.toJSONSchema(scenarioSchema),
  'character.schema.json': z.toJSONSchema(characterBookSchema),
  'world.schema.json': z.toJSONSchema(worldSchema),
  'campaigns.schema.json': z.toJSONSchema(campaignListSchema),
  'coming.schema.json': z.toJSONSchema(comingListSchema),
});

export const jsonText = (schema: unknown): string => `${JSON.stringify(schema, null, 2)}\n`;
