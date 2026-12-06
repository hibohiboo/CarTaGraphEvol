import { PROPOSAL_LABEL, REPO } from '../config.ts';
import type { IssueDraft } from '../domain/proposal/draft.ts';
import { toProposalSummary, type ProposalSummary } from '../domain/proposal/summary.ts';
import { isObject } from '../domain/shape.ts';

/** GitHub の Issue とのやりとり。提案は Issue が正（AGENTS.md「どこが正か」） */

const API = `https://api.github.com/repos/${REPO.owner}/${REPO.name}`;

/** トークンが無いときの予備：中身を書き込んだ新規 Issue の画面の URL */
export function newIssueUrl(draft: IssueDraft): string {
  const q = new URLSearchParams({ title: draft.title, body: draft.body, labels: PROPOSAL_LABEL });
  return `https://github.com/${REPO.owner}/${REPO.name}/issues/new?${q.toString()}`;
}

export const issueUrl = (n: number): string =>
  `https://github.com/${REPO.owner}/${REPO.name}/issues/${String(n)}`;

export async function postProposal(
  draft: IssueDraft,
  token: string,
): Promise<{ number: number; html_url: string }> {
  const res = await fetch(`${API}/issues`, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({ ...draft, labels: [PROPOSAL_LABEL] }),
  });
  if (!res.ok) throw new Error(`送れませんでした（${String(res.status)}）`);
  const data: unknown = await res.json();
  if (!isObject(data) || typeof data.number !== 'number' || typeof data.html_url !== 'string') {
    throw new Error('送ったあとの返事が読めませんでした');
  }
  return { number: data.number, html_url: data.html_url };
}

/** 提案の一覧。公開リポジトリなのでトークン無しで読める */
export async function listProposals(): Promise<ProposalSummary[]> {
  const q = new URLSearchParams({ labels: PROPOSAL_LABEL, state: 'all', per_page: '50' });
  const res = await fetch(`${API}/issues?${q.toString()}`, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) throw new Error(`読めませんでした（${String(res.status)}）`);
  const data: unknown = await res.json();
  if (!Array.isArray(data)) throw new Error('一覧が読めませんでした');
  return data.flatMap((d: unknown) => {
    const p = toProposalSummary(d);
    return p ? [p] : [];
  });
}
