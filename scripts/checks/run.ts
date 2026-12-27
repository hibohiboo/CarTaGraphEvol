/** npm run build のあとに流す（apps/web/dist/ の下に書き出すため） */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from '../repo-files.ts';
import { checkSections, checksPage } from './page.ts';

const dir = join(root, 'apps/web/dist/checks');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'index.html'), checksPage(checkSections()));
