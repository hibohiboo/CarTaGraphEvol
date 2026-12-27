import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const root = join(import.meta.dirname, '..');

/** 形は、読む側がスキーマで確かめる */
export const readJson = (path: string): unknown =>
  JSON.parse(readFileSync(join(root, path), 'utf8'));
