import { describe, expect, it } from 'vitest';
import { latestMainRun } from '../scripts/vrt-baseline.ts';

const artifact = (id: number, branch: string, at: string, expired = false) => ({
  expired,
  created_at: at,
  workflow_run: { id, head_branch: branch },
});

describe('VRT の基準を選ぶ（#68）', () => {
  it('一覧の並びによらず、main でいちばん新しい実行を選ぶ', () => {
    const list = [
      artifact(1, 'main', '2026-12-08T22:35:53Z'),
      artifact(3, 'main', '2026-12-08T22:37:29Z'),
      artifact(2, 'main', '2026-12-08T22:36:21Z'),
    ];
    expect(latestMainRun(list)).toBe(3);
  });
  it('期限切れと、main 以外は選ばない', () => {
    const list = [
      artifact(1, 'main', '2026-12-08T10:00:00Z'),
      artifact(2, 'main', '2026-12-08T11:00:00Z', true),
      artifact(3, 'id/9', '2026-12-08T12:00:00Z'),
    ];
    expect(latestMainRun(list)).toBe(1);
  });
  it('見つからなければ undefined', () => {
    expect(latestMainRun([])).toBeUndefined();
    expect(latestMainRun('x')).toBeUndefined();
  });
});
