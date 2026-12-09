import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { jsonSchemas, jsonText } from '../src/json-schema.ts';

describe('エディタ用の JSON Schema（#70）', () => {
  it('json/ のファイルは、スキーマから書き出したものと同じ（違えば npm run schema:json）', () => {
    const stale = Object.entries(jsonSchemas())
      .filter(
        ([name, schema]) =>
          readFileSync(join(import.meta.dirname, '..', 'json', name), 'utf8') !== jsonText(schema),
      )
      .map(([name]) => name);
    expect(stale).toEqual([]);
  });
});
