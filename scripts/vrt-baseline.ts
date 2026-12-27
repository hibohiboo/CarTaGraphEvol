import { artifactSchema } from '@cartagraph/schema/github/api.ts';
import { readEach } from '@cartagraph/schema/read.ts';

/** 一覧は作った時刻の順に並んでいないので、created_at で選ぶ（#68） */
export function latestMainRun(list: unknown): number | undefined {
  const runs = (readEach(artifactSchema, list) ?? [])
    .filter((a) => !a.expired && a.workflow_run.head_branch === 'main')
    .map((a) => ({ id: a.workflow_run.id, at: a.created_at ?? '' }));
  const latest = runs.reduce<(typeof runs)[number] | undefined>(
    (best, r) => (!best || r.at > best.at ? r : best),
    undefined,
  );
  return latest?.id;
}
