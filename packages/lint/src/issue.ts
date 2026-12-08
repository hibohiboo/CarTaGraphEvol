import { REPO } from '@cartagraph/core/repo.ts';

/** ルールのきっかけになった Issue の URL（meta.docs.url に使う） */
export const issueUrl = (n: number): string =>
  `https://github.com/${REPO.owner}/${REPO.name}/issues/${String(n)}`;
