import { describe, expect, it } from 'vitest';
import { artifactSchema, issueSummarySchema } from '../src/github/api.ts';
import { readEach } from '../src/read.ts';

describe('GitHub の返事（#81）', () => {
  it('提案の一覧：要る項目だけを取り出し、形が違うものは捨てる', () => {
    const issue = {
      number: 3,
      title: 't',
      html_url: 'u',
      state: 'closed',
      state_reason: 'completed',
      body: '…',
    };
    expect(readEach(issueSummarySchema, [issue, { number: '3' }])).toEqual([
      { number: 3, title: 't', html_url: 'u', state: 'closed', state_reason: 'completed' },
    ]);
  });
  it('提案の一覧：閉じた理由が無ければ null', () => {
    const open = { number: 1, title: 't', html_url: 'u', state: 'open' };
    expect(issueSummarySchema.parse(open).state_reason).toBeNull();
  });
  it('成果物：実行の id が無いものは読まない', () => {
    expect(artifactSchema.safeParse({ workflow_run: { head_branch: 'main' } }).success).toBe(false);
    expect(artifactSchema.safeParse({ workflow_run: null }).success).toBe(false);
  });
});

describe('一覧を読む（readEach）', () => {
  it('配列でなければ undefined', () => {
    expect(readEach(issueSummarySchema, { items: [] })).toBeUndefined();
  });
});
