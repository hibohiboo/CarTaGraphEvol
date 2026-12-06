/**
 * main で最後に VRT の基準（成果物 vrt-baseline）を残した CI の実行を探し、その id を出す（#13）。
 * GitHub Actions の中で、GITHUB_TOKEN と GITHUB_REPOSITORY を使って動く。見つからなければ何も出さない。
 */
import { appendFileSync } from 'node:fs';

const token = process.env.GITHUB_TOKEN ?? '';
const repo = process.env.GITHUB_REPOSITORY ?? '';
const headers = { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` };

const res = await fetch(
  `https://api.github.com/repos/${repo}/actions/artifacts?name=vrt-baseline&per_page=20`,
  { headers },
);
if (!res.ok) throw new Error(`成果物の一覧が読めない（${String(res.status)}）`);
const data: unknown = await res.json();

const runId = (() => {
  if (typeof data !== 'object' || data === null || !('artifacts' in data)) return undefined;
  const list: unknown = data.artifacts;
  if (!Array.isArray(list)) return undefined;
  for (const a of list as unknown[]) {
    if (typeof a !== 'object' || a === null) continue;
    const expired = 'expired' in a && a.expired === true;
    const run = 'workflow_run' in a ? a.workflow_run : undefined;
    if (expired || typeof run !== 'object' || run === null) continue;
    const branch = 'head_branch' in run ? run.head_branch : undefined;
    const id = 'id' in run ? run.id : undefined;
    if (branch === 'main' && typeof id === 'number') return id;
  }
  return undefined;
})();

if (runId === undefined) {
  process.stdout.write('main の基準が見つからない。今回撮ったものを基準にする\n');
} else {
  process.stdout.write(`main の基準：実行 ${String(runId)}\n`);
  const out = process.env.GITHUB_OUTPUT;
  if (out) appendFileSync(out, `run-id=${String(runId)}\n`);
}
