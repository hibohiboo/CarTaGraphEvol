import { describe, expect, it } from 'vitest';
import { choose, currentScene, startPlay } from '../src/game.ts';
import { draftProposal, proposalStatus, toProposalSummary } from '../src/proposal.ts';
import type { Scenario } from '../src/scenario/types.ts';

const scenario: Scenario = {
  id: 't',
  title: 'テスト',
  start: 'a',
  scenes: {
    a: { text: ['はじめ'], choices: [{ label: '進む', to: 'b', from: 'seed' }] },
    b: { text: ['おわり'], choices: [], end: true },
  },
};

describe('遊ぶ', () => {
  it('選ぶと次の場面へ進み、足跡に選んだ選択肢が残る', () => {
    const first = startPlay(scenario);
    const choice = currentScene(first).choices[0];
    if (!choice) throw new Error('選択肢がない');
    const next = choose(first, choice);
    expect(next.sceneId).toBe('b');
    expect(next.footprints).toEqual([{ sceneId: 'a', choice: '進む' }, { sceneId: 'b' }]);
  });
});

describe('提案', () => {
  it('場面と足跡を本文に入れる', () => {
    const draft = draftProposal(startPlay(scenario), '  別の道を探す\n詳しく  ');
    expect(draft.title).toBe('提案：テスト／a：別の道を探す');
    expect(draft.body).toContain('- 足跡：a');
    expect(draft.body).toContain('<!-- cartagraph-proposal {"scenario":"t","scene":"a"} -->');
  });

  it('閉じた理由で、反映済みと見送りを分ける', () => {
    const base = { number: 1, title: '', html_url: '' };
    expect(proposalStatus({ ...base, state: 'open', state_reason: null })).toBe('未対応');
    expect(proposalStatus({ ...base, state: 'closed', state_reason: 'completed' })).toBe(
      '反映済み',
    );
    expect(proposalStatus({ ...base, state: 'closed', state_reason: 'not_planned' })).toBe(
      '見送り',
    );
  });

  it('GitHub の返事から一覧の項目を取り出し、形が違うものは捨てる', () => {
    expect(
      toProposalSummary({
        number: 3,
        title: 't',
        html_url: 'u',
        state: 'closed',
        state_reason: 'completed',
        body: '…',
      }),
    ).toEqual({ number: 3, title: 't', html_url: 'u', state: 'closed', state_reason: 'completed' });
    expect(toProposalSummary({ number: '3' })).toBeUndefined();
  });
});
