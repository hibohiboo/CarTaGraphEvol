/**
 * main で最後に VRT の基準（成果物 vrt-baseline）を残した CI の実行を探し、その id を出す（#13）。
 * GitHub Actions の中で、GITHUB_TOKEN と GITHUB_REPOSITORY を使って動く。見つからなければ何も出さない。
 */
import { appendFileSync } from 'node:fs';
import { artifactListSchema } from '@cartagraph/schema/github/api.ts';
import { latestMainRun } from './vrt-baseline.ts';

const token = process.env.GITHUB_TOKEN ?? '';
const repo = process.env.GITHUB_REPOSITORY ?? '';
const headers = { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` };

const res = await fetch(
  `https://api.github.com/repos/${repo}/actions/artifacts?name=vrt-baseline&per_page=100`,
  { headers },
);
if (!res.ok) throw new Error(`成果物の一覧が読めない（${String(res.status)}）`);
const list = artifactListSchema.safeParse(await res.json());
const runId = list.success ? latestMainRun(list.data.artifacts) : undefined;

if (runId === undefined) {
  process.stdout.write('main の基準が見つからない。今回撮ったものを基準にする\n');
} else {
  process.stdout.write(`main の基準：実行 ${String(runId)}\n`);
  const out = process.env.GITHUB_OUTPUT;
  if (out) appendFileSync(out, `run-id=${String(runId)}\n`);
}
