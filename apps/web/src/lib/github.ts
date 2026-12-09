import { REPO } from '@cartagraph/lint/repo.ts';
import { PROPOSAL_LABEL } from '../config.ts';
import type { IssueDraft } from '@cartagraph/core/proposal/draft.ts';
import { toProposalSummary, type ProposalSummary } from '@cartagraph/core/proposal/summary.ts';
import {
  applyTextEdits,
  draftTextPr,
  formatScenarioJson,
  scenarioFile,
  type TextEdit,
} from '@cartagraph/core/scenario/edit.ts';
import { parseScenario } from '@cartagraph/schema/scenario.ts';
import { isObject } from '@cartagraph/core/shape.ts';

/** GitHub とのやりとり。提案は Issue が正（AGENTS.md「どこが正か」）。文の直しは PR にする（#29） */

const API = `https://api.github.com/repos/${REPO.owner}/${REPO.name}`;

/** トークンが無いときの予備：中身を書き込んだ新規 Issue の画面の URL。ラベルの既定は提案 */
export function newIssueUrl(draft: IssueDraft, label: string = PROPOSAL_LABEL): string {
  const q = new URLSearchParams({ title: draft.title, body: draft.body, labels: label });
  return `https://github.com/${REPO.owner}/${REPO.name}/issues/new?${q.toString()}`;
}

export const issueUrl = (n: number): string =>
  `https://github.com/${REPO.owner}/${REPO.name}/issues/${String(n)}`;

/** Issue を作る。ラベルの既定は提案（気づきは REPORT_LABEL、#58） */
export async function postProposal(
  draft: IssueDraft,
  token: string,
  label: string = PROPOSAL_LABEL,
): Promise<{ number: number; html_url: string }> {
  const res = await fetch(`${API}/issues`, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({ ...draft, labels: [label] }),
  });
  if (!res.ok) throw new Error(`送れませんでした（${String(res.status)}）`);
  const data: unknown = await res.json();
  if (!isObject(data) || typeof data.number !== 'number' || typeof data.html_url !== 'string') {
    throw new Error('送ったあとの返事が読めませんでした');
  }
  return { number: data.number, html_url: data.html_url };
}

/** 提案の一覧。公開リポジトリなのでトークン無しで読める。signal で読むのを止められる */
export async function listProposals(signal?: AbortSignal): Promise<ProposalSummary[]> {
  const q = new URLSearchParams({ labels: PROPOSAL_LABEL, state: 'all', per_page: '50' });
  const res = await fetch(`${API}/issues?${q.toString()}`, {
    headers: { Accept: 'application/vnd.github+json' },
    signal,
  });
  if (!res.ok) throw new Error(`読めませんでした（${String(res.status)}）`);
  const data: unknown = await res.json();
  if (!Array.isArray(data)) throw new Error('一覧が読めませんでした');
  return data.flatMap((d: unknown) => {
    const p = toProposalSummary(d);
    return p ? [p] : [];
  });
}

const headers = (token: string) => ({
  Accept: 'application/vnd.github+json',
  Authorization: `Bearer ${token}`,
  'X-GitHub-Api-Version': '2022-11-28',
});

/** しくじった理由：GitHub の返した文と、よくある原因（#31） */
async function reason(res: Response): Promise<string> {
  const data: unknown = await res.json().catch(() => undefined);
  const message = isObject(data) && typeof data.message === 'string' ? data.message : '';
  const hint =
    res.status === 401
      ? 'トークンが違うか、期限が切れています。'
      : res.status === 403 || res.status === 404
        ? 'トークンの権限に、Contents と Pull requests の Read and write があるかを、GitHub の設定で確かめてください。'
        : '';
  return [hint, message && `GitHub：${message}`].filter(Boolean).join(' ');
}

/** GitHub の API を呼び、返事の JSON を返す。しくじったら、どの段かを添えて止める */
async function call(
  what: string,
  url: string,
  token: string,
  init: { method?: string; body?: unknown } = {},
): Promise<Record<string, unknown>> {
  const res = await fetch(url, {
    method: init.method ?? 'GET',
    headers: headers(token),
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  if (!res.ok) {
    throw new Error(`${what}でしくじりました（${String(res.status)}）。${await reason(res)}`);
  }
  const data: unknown = await res.json();
  if (!isObject(data)) throw new Error(`${what}の返事が読めませんでした`);
  return data;
}

const fromBase64 = (b64: string): string =>
  new TextDecoder().decode(Uint8Array.from(atob(b64.replaceAll('\n', '')), (c) => c.charCodeAt(0)));

const toBase64 = (text: string): string =>
  btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join(''));

/**
 * 直した文を、main から切ったブランチにコミットし、PR を作る（#29）。
 * いまの main のファイルに直しを当てるので、ほかの変更は消さない。直す前の文が main で変わっていたら止める。
 */
export async function openTextPr(
  scenario: { id: string; title: string },
  edits: TextEdit[],
  token: string,
): Promise<{ number: number; html_url: string }> {
  const path = scenarioFile(scenario.id);
  const ref = await call('main を読むところ', `${API}/git/ref/heads/main`, token);
  const sha = isObject(ref.object) ? ref.object.sha : undefined;
  const file = await call('シナリオを読むところ', `${API}/contents/${path}?ref=main`, token);
  if (typeof sha !== 'string' || typeof file.content !== 'string' || typeof file.sha !== 'string') {
    throw new Error('main のシナリオが読めませんでした');
  }
  const next = applyTextEdits(JSON.parse(fromBase64(file.content)), edits);
  parseScenario(next, path); // 形がくずれていないことを、送る前に確かめる
  const draft = draftTextPr(scenario.title, edits);
  const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const branch = `text/${scenario.id}-${stamp}`;
  await call('ブランチを作るところ', `${API}/git/refs`, token, {
    method: 'POST',
    body: { ref: `refs/heads/${branch}`, sha },
  });
  await call('コミットするところ', `${API}/contents/${path}`, token, {
    method: 'PUT',
    body: {
      message: draft.title,
      content: toBase64(formatScenarioJson(next)),
      sha: file.sha,
      branch,
    },
  });
  const pr = await call('PR を作るところ', `${API}/pulls`, token, {
    method: 'POST',
    body: { title: draft.title, body: draft.body, head: branch, base: 'main' },
  });
  if (typeof pr.number !== 'number' || typeof pr.html_url !== 'string') {
    throw new Error('PR を作ったあとの返事が読めませんでした');
  }
  return { number: pr.number, html_url: pr.html_url };
}
