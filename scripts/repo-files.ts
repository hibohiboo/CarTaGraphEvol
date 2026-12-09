/**
 * スクリプトから、リポジトリのルートにあるファイルを読む（#82。check-scenarios と replay-report に書き写されていた）。
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** リポジトリのルート */
export const root = join(import.meta.dirname, '..');

/** ルートからのパスで JSON を読む。形は読む側がスキーマで確かめる */
export const readJson = (path: string): unknown =>
  JSON.parse(readFileSync(join(root, path), 'utf8'));
