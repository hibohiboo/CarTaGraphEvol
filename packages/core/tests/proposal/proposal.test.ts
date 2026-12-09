import { describe, expect, it } from 'vitest';
import { handOf } from '../../src/card/character.ts';
import { playCard, startPlay } from '../../src/game/play.ts';
import { draftProposal } from '../../src/proposal/draft.ts';
import { proposalStatus, toProposalSummary } from '../../src/proposal/summary.ts';
import { book, card, character, scenario } from '@cartagraph/schema/tests/fixtures.ts';

describe('提案', () => {
  it('場面・キャラクター・手札・足跡を本文に入れる', () => {
    const play = playCard(startPlay(scenario(), character), card('peek'));
    const draft = draftProposal(play, handOf(book, character), '  扉をたたく\n詳しく  ');
    expect(draft.title).toBe('提案：テスト／はじめ：扉をたたく');
    expect(draft.body).toContain('- 手札：押す（力）、話す（話術）、のぞく（観察）');
    expect(draft.body).toContain('- 足跡：a:のぞく');
    expect(draft.body).toContain('<!-- cartagraph-proposal {"scenario":"t","beat":"a"} -->');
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
