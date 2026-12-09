import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { jsonSchemas, jsonText } from '../src/json-schema.ts';

describe('エディタ用の JSON Schema（#70）', () => {
  it.each(Object.entries(jsonSchemas()))(
    '%s は、スキーマから書き出したものと同じ（違えば npm run schema:json）',
    (name, schema) => {
      const file = readFileSync(join(import.meta.dirname, '..', 'json', name), 'utf8');
      expect(file).toBe(jsonText(schema));
    },
  );
});
