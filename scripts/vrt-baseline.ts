/**
 * 成果物 vrt-baseline の一覧から、main で最後に基準を残した CI の実行の id を選ぶ（#13・#68）。
 * 一覧は作った時刻の順に並んでいないので、created_at がいちばん新しいものを選ぶ。
 */
export function latestMainRun(list: unknown): number | undefined {
  if (!Array.isArray(list)) return undefined;
  let best: { id: number; at: string } | undefined;
  for (const a of list as unknown[]) {
    if (typeof a !== 'object' || a === null) continue;
    const expired = 'expired' in a && a.expired === true;
    const at = 'created_at' in a && typeof a.created_at === 'string' ? a.created_at : '';
    const run = 'workflow_run' in a ? a.workflow_run : undefined;
    if (expired || typeof run !== 'object' || run === null) continue;
    const branch = 'head_branch' in run ? run.head_branch : undefined;
    const id = 'id' in run ? run.id : undefined;
    if (branch !== 'main' || typeof id !== 'number') continue;
    if (!best || at > best.at) best = { id, at };
  }
  return best?.id;
}
