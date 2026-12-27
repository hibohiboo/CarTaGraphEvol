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
import { changesOf, draftScenarioPr } from '@cartagraph/core/scenario/changes.ts';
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

/** GitHub とのやりとり。提案は Issue が正（AGENTS.md「どこが正か」）。文の直し（#29）と「シナリオ編集」（#168）は PR にする */

const API = `https://api.github.com/repos/${REPO.owner}/${REPO.name}`;

/** トークンが無いときの予備：中身を書き込んだ新規 Issue の画面の URL。ラベルの既定は提案 */
export function newIssueUrl(draft: IssueDraft, label: string = PROPOSAL_LABEL): string {
  const q = new URLSearchParams({ title: draft.title, body: draft.body, labels: label });
  return `https://github.com/${REPO.owner}/${REPO.name}/issues/new?${q.toString()}`;
}

export const issueUrl = (n: number): string =>
  `https://github.com/${REPO.owner}/${REPO.name}/issues/${String(n)}`;

/** トークン無しで読むとき（提案の一覧） */
const ACCEPT = { Accept: 'application/vnd.github+json' };

/** トークンを添えて読み書きするとき */
const headers = (token: string) => ({
  ...ACCEPT,
  Authorization: `Bearer ${token}`,
  'X-GitHub-Api-Version': '2022-11-28',
});

/** Issue を作る。ラベルの既定は提案（気づきは REPORT_LABEL、#58） */
export async function postProposal(
  draft: IssueDraft,
  token: string,
  label: string = PROPOSAL_LABEL,
): Promise<Created> {
  const res = await fetch(`${API}/issues`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ ...draft, labels: [label] }),
  });
  if (!res.ok) throw new Error(`送れませんでした（${String(res.status)}）`);
  const created = createdSchema.safeParse(await res.json());
  if (!created.success) throw new Error('送ったあとの返事が読めませんでした');
  return created.data;
}

/** 提案の一覧。公開リポジトリなのでトークン無しで読める */
export async function listProposals(): Promise<ProposalSummary[]> {
  const q = new URLSearchParams({ labels: PROPOSAL_LABEL, state: 'all', per_page: '50' });
  const res = await fetch(`${API}/issues?${q.toString()}`, {
    headers: ACCEPT,
  });
  if (!res.ok) throw new Error(`読めませんでした（${String(res.status)}）`);
  // 形の違う Issue は捨てる
  const items = readEach(issueSummarySchema, await res.json());
  if (!items) throw new Error('一覧が読めませんでした');
  return items;
}

/** しくじった理由：GitHub の返した文と、よくある原因（#31） */
async function reason(res: Response): Promise<string> {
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

/** GitHub の API を呼び、返事の JSON を形（schema）で読んで返す。しくじったら、どの段かを添えて止める */
async function call<T>(
  what: string,
  url: string,
  token: string,
  schema: Schema<T>,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const res = await fetch(url, {
    method: init.method ?? 'GET',
    headers: headers(token),
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  if (!res.ok) {
    throw new Error(`${what}でしくじりました（${String(res.status)}）。${await reason(res)}`);
  }
  const data = schema.safeParse(await res.json());
  if (!data.success) throw new Error(`${what}で、GitHub の返事が思っていた形と違いました`);
  return data.data;
}

const fromBase64 = (b64: string): string =>
  new TextDecoder().decode(Uint8Array.from(atob(b64.replaceAll('\n', '')), (c) => c.charCodeAt(0)));

const toBase64 = (text: string): string =>
  btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join(''));

/** main から切ったブランチに、ファイルを1つコミットして、PR を作る。新しいファイルなら sha は無い */
async function commitPr(
  file: { path: string; sha: string | undefined; content: string },
  branch: string,
  draft: { title: string; body: string },
  token: string,
): Promise<Created> {
  const ref = await call('main を読むところ', `${API}/git/ref/heads/main`, token, refSchema);
  await call('ブランチを作るところ', `${API}/git/refs`, token, anyObjectSchema, {
    method: 'POST',
    body: { ref: `refs/heads/${branch}`, sha: ref.object.sha },
  });
  await call('コミットするところ', `${API}/contents/${file.path}`, token, anyObjectSchema, {
    method: 'PUT',
    body: { message: draft.title, content: toBase64(file.content), sha: file.sha, branch },
  });
  return call('PR を作るところ', `${API}/pulls`, token, createdSchema, {
    method: 'POST',
    body: { title: draft.title, body: draft.body, head: branch, base: 'main' },
  });
}

/** いまの main のファイル：読んだままの JSON と、書き換えに要る sha */
async function mainFile(path: string, token: string): Promise<{ data: unknown; sha: string }> {
  const file = await call(
    `${path} を読むところ`,
    `${API}/contents/${path}?ref=main`,
    token,
    fileSchema,
  );
  return { data: JSON.parse(fromBase64(file.content)), sha: file.sha };
}

/** ブランチの名前の後ろに付ける、いまの日時 */
const stampOf = () => new Date().toISOString().replace(/\D/g, '').slice(0, 14);

/**
 * 直した文を、main から切ったブランチにコミットし、PR を作る（#29）。
 * いまの main のファイルに直しを当てるので、ほかの変更は消さない。直す前の文が main で変わっていたら止める。
 */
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

/** main にそのファイルがあるか */
async function existsOnMain(path: string, token: string): Promise<boolean> {
  const res = await fetch(`${API}/contents/${path}?ref=main`, { headers: headers(token) });
  if (res.status === 404) return false;
  if (!res.ok) {
    throw new Error(
      `ファイルを探すところでしくじりました（${String(res.status)}）。${await reason(res)}`,
    );
  }
  return true;
}

/**
 * 「シナリオ編集」で直したシナリオを、main から切ったブランチにコミットし、PR を作る（#168）。
 * シナリオ全体を書き換えるので、アプリが読んだシナリオ（before）と main が違えば止める。
 * 書き出すときは、main の JSON のキーの並びにそろえる。
 * after の id が before と違えば、コピーして新しく作ったシナリオなので、新しいファイルとして足す
 */
export async function openScenarioPr(
  before: Scenario,
  after: Scenario,
  token: string,
): Promise<Created> {
  const main = await mainFile(scenarioFile(before.id), token);
  if (
    JSON.stringify(parseScenario(main.data, scenarioFile(before.id))) !== JSON.stringify(before)
  ) {
    throw new Error('このシナリオは main で変わっています。読み込み直してから直してください');
  }
  const path = scenarioFile(after.id);
  parseScenario(after, path); // 形がくずれていないことを、送る前に確かめる
  const copied = before.id !== after.id;
  if (copied && (await existsOnMain(path, token))) {
    throw new Error(`${path} は main にもうあります。別の id にしてください`);
  }
  return commitPr(
    {
      path,
      sha: copied ? undefined : main.sha,
      content: formatScenarioJson(keepOrder(main.data, after)),
    },
    `write/${after.id}-${stampOf()}`,
    draftScenarioPr(after.title, changesOf(before, after)),
    token,
  );
}

/**
 * 「世界観」で直した世界観カードを、main から切ったブランチにコミットし、PR を作る（#225）。
 * いまの main に直しを当て直すので、ほかのカードの変更は消さない
 */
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
