/**
 * 検査の一覧のページ（#167）を apps/web/dist/checks/index.html に書き出す。npm run build のあとに流す
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from '../repo-files.ts';
import { checkSections, checksPage } from './page.ts';

const dir = join(root, 'apps/web/dist/checks');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'index.html'), checksPage(checkSections()));
