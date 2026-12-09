/**
 * スキーマ（@cartagraph/schema）から、エディタ用の JSON Schema を書き出す（#70）。
 * スキーマを変えたら `npm run schema:json` で書き出し直す。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { jsonSchemas, jsonText } from '@cartagraph/schema/json-schema.ts';

const dir = join(import.meta.dirname, '..', 'packages', 'schema', 'json');
mkdirSync(dir, { recursive: true });
for (const [name, schema] of Object.entries(jsonSchemas())) {
  writeFileSync(join(dir, name), jsonText(schema));
  process.stdout.write(`書き出した：packages/schema/json/${name}\n`);
}
