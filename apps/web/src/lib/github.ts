import { REPO } from '@cartagraph/lint/repo.ts';
import { PROPOSAL_LABEL } from '../config.ts';
import type { IssueDraft } from '@cartagraph/core/proposal/draft.ts';
import type { ProposalSummary } from '@cartagraph/core/proposal/summary.ts';
import {
  applyTextEdits,
  draftTextPr,
  formatScenarioJson,
  scenarioFile,
  type TextEdit,
} from '@cartagraph/core/scenario/edit.ts';
import { changesOf, draftScenarioPr, hasChanges } from '@cartagraph/core/scenario/changes.ts';
import { baseOf, hasConflicts, rebaseScenario } from '@cartagraph/core/scenario/draft/rebase.ts';
import { keepOrder } from '@cartagraph/core/scenario/write.ts';
import {
  draftWorldPr,
  isWorldChanged,
  rebase,
  WORLD_FILE,
  worldChangesOf,
} from '@cartagraph/core/world/edit.ts';
import { parseWorld, type World } from '@cartagraph/schema/game/world.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import {
  anyObjectSchema,
  createdSchema,
  errorSchema,
  fileSchema,
  issueSummarySchema,
  refSchema,
  type Created,
} from '@cartagraph/schema/github/api.ts';
import { readEach, type Schema } from '@cartagraph/schema/read.ts';

/** 提案は Issue、直しは PR にする（AGENTS.md「どこが正か」） */

const API = `https://api.github.com/repos/${REPO.owner}/${REPO.name}`;

/** トークンが無いときの予備 */
export function newIssueUrl(draft: IssueDraft, label: string = PROPOSAL_LABEL): string {
  const q = new URLSearchParams({ title: draft.title, body: draft.body, labels: label });
  return `https://github.com/${REPO.owner}/${REPO.name}/issues/new?${q.toString()}`;
}

export const issueUrl = (n: number): string =>
  `https://github.com/${REPO.owner}/${REPO.name}/issues/${String(n)}`;

const PUBLIC_HEADERS = { Accept: 'application/vnd.github+json' };

const authHeaders = (token: string) => ({
  ...PUBLIC_HEADERS,
  Authorization: `Bearer ${token}`,
  'X-GitHub-Api-Version': '2022-11-28',
});

export async function postProposal(
  draft: IssueDraft,
  token: string,
  label: string = PROPOSAL_LABEL,
): Promise<Created> {
  const res = await fetch(`${API}/issues`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ ...draft, labels: [label] }),
  });
  if (!res.ok) throw new Error(`送れませんでした（${String(res.status)}）`);
  const created = createdSchema.safeParse(await res.json());
  if (!created.success) throw new Error('送ったあとの返事が読めませんでした');
  return created.data;
}

/** 公開リポジトリなので、トークン無しで読める */
export async function listProposals(): Promise<ProposalSummary[]> {
  const q = new URLSearchParams({ labels: PROPOSAL_LABEL, state: 'all', per_page: '50' });
  const res = await fetch(`${API}/issues?${q.toString()}`, {
    headers: PUBLIC_HEADERS,
  });
  if (!res.ok) throw new Error(`読めませんでした（${String(res.status)}）`);
  const items = readEach(issueSummarySchema, await res.json());
  if (!items) throw new Error('一覧が読めませんでした');
  return items;
}

async function failureReason(res: Response): Promise<string> {
  const error = errorSchema.safeParse(await res.json().catch(() => undefined));
  const message = error.success ? error.data.message : '';
  const hint =
    res.status === 401
      ? 'トークンが違うか、期限が切れています。'
      : res.status === 403 || res.status === 404
        ? 'トークンの権限に、Contents と Pull requests の Read and write があるかを、GitHub の設定で確かめてください。'
        : '';
  return [hint, message && `GitHub：${message}`].filter(Boolean).join(' ');
}

async function requestJson<T>(
  what: string,
  url: string,
  token: string,
  schema: Schema<T>,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const res = await fetch(url, {
    method: init.method ?? 'GET',
    headers: authHeaders(token),
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  if (!res.ok) {
    throw new Error(
      `${what}でしくじりました（${String(res.status)}）。${await failureReason(res)}`,
    );
  }
  const data = schema.safeParse(await res.json());
  if (!data.success) throw new Error(`${what}で、GitHub の返事が思っていた形と違いました`);
  return data.data;
}

const fromBase64 = (b64: string): string =>
  new TextDecoder().decode(Uint8Array.from(atob(b64.replaceAll('\n', '')), (c) => c.charCodeAt(0)));

const toBase64 = (text: string): string =>
  btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join(''));

/** 新しいファイルなら sha は無い */
async function commitPr(
  file: { path: string; sha: string | undefined; content: string },
  branch: string,
  draft: { title: string; body: string },
  token: string,
): Promise<Created> {
  const ref = await requestJson('main を読むところ', `${API}/git/ref/heads/main`, token, refSchema);
  await requestJson('ブランチを作るところ', `${API}/git/refs`, token, anyObjectSchema, {
    method: 'POST',
    body: { ref: `refs/heads/${branch}`, sha: ref.object.sha },
  });
  await requestJson('コミットするところ', `${API}/contents/${file.path}`, token, anyObjectSchema, {
    method: 'PUT',
    body: { message: draft.title, content: toBase64(file.content), sha: file.sha, branch },
  });
  return requestJson('PR を作るところ', `${API}/pulls`, token, createdSchema, {
    method: 'POST',
    body: { title: draft.title, body: draft.body, head: branch, base: 'main' },
  });
}

async function mainFile(path: string, token: string): Promise<{ data: unknown; sha: string }> {
  const file = await requestJson(
    `${path} を読むところ`,
    `${API}/contents/${path}?ref=main`,
    token,
    fileSchema,
  );
  return { data: JSON.parse(fromBase64(file.content)), sha: file.sha };
}

const stampOf = () => new Date().toISOString().replace(/\D/g, '').slice(0, 14);

/** いまの main のファイルに直しを当てるので、ほかの変更は消さない。直す前の文が main で変わっていたら止める */
export async function openTextPr(
  scenario: { id: string; title: string },
  edits: TextEdit[],
  token: string,
): Promise<Created> {
  const path = scenarioFile(scenario.id);
  const main = await mainFile(path, token);
  const next = applyTextEdits(main.data, edits);
  parseScenario(next, path); // 形がくずれていないことを、送る前に確かめる
  return commitPr(
    { path, sha: main.sha, content: formatScenarioJson(next) },
    `text/${scenario.id}-${stampOf()}`,
    draftTextPr(scenario.title, edits),
    token,
  );
}

async function existsOnMain(path: string, token: string): Promise<boolean> {
  const res = await fetch(`${API}/contents/${path}?ref=main`, { headers: authHeaders(token) });
  if (res.status === 404) return false;
  if (!res.ok) {
    throw new Error(
      `ファイルを探すところでしくじりました（${String(res.status)}）。${await failureReason(res)}`,
    );
  }
  return true;
}

/**
 * 編集した所だけを、いまの main に当て直すので、ほかの変更は消さない。
 * after の id が before と違えば、コピーとして新しいファイルを足す。sent は、もう PR に送った内容（#263）
 */
export async function openScenarioPr(
  { before, after, sent }: { before: Scenario; after: Scenario; sent: Scenario[] },
  token: string,
): Promise<Created> {
  const path = scenarioFile(after.id);
  parseScenario(after, path); // 形がくずれていないことを、送る前に確かめる
  const isNew = before.id !== after.id && !(await existsOnMain(path, token));
  const main = await mainFile(isNew ? scenarioFile(before.id) : path, token);
  const now = isNew ? before : parseScenario(main.data, path);
  const next = isNew ? after : rebasedOnMain({ before, after, sent }, now);
  const changes = changesOf(now, next);
  if (!hasChanges(changes)) throw new Error('この編集は、もう main に入っています');
  return commitPr(
    {
      path,
      sha: isNew ? undefined : main.sha,
      content: formatScenarioJson(keepOrder(main.data, next)),
    },
    `write/${after.id}-${stampOf()}`,
    draftScenarioPr(after.title, changes),
    token,
  );
}

function rebasedOnMain(
  draft: { before: Scenario; after: Scenario; sent: Scenario[] },
  now: Scenario,
): Scenario {
  const { after, sent } = draft;
  const base = baseOf(draft);
  if (!base) {
    throw new Error(`${scenarioFile(after.id)} は main にもうあります。別の id にしてください`);
  }
  const { scenario, conflicts } = rebaseScenario({ base, sent }, after, now);
  if (hasConflicts(conflicts)) {
    throw new Error(
      '同じ所が main でも変わっています。アプリを読み込み直して、確かめてから PR にしてください',
    );
  }
  return scenario;
}

/** いまの main に直しを当て直すので、ほかのカードの変更は消さない */
export async function openWorldPr(before: World, after: World, token: string): Promise<Created> {
  const main = await mainFile(WORLD_FILE, token);
  const now = parseWorld(main.data, WORLD_FILE);
  const next = rebase(before, after, now);
  const changes = worldChangesOf(now, next);
  if (!isWorldChanged(changes)) throw new Error('この直しは、もう main に入っています');
  return commitPr(
    {
      path: WORLD_FILE,
      sha: main.sha,
      content: formatScenarioJson(keepOrder(main.data, next)),
    },
    `world/${stampOf()}`,
    draftWorldPr(changes),
    token,
  );
}

/** リポジトリのファイルを、GitHub で開く */
export const sourceUrl = (path: string): string =>
  `https://github.com/${REPO.owner}/${REPO.name}/blob/main/${path}`;
