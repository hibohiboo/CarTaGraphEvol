import { REPO } from './repo.ts';

export const issueUrl = (n: number): string =>
  `https://github.com/${REPO.owner}/${REPO.name}/issues/${String(n)}`;
