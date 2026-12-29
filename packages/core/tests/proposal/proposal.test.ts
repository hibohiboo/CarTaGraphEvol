import { describe, expect, it } from 'vitest';
import { startAs } from '../start.ts';
import { handOf } from '../../src/card/character.ts';
import { playCard } from '../../src/game/progress/card.ts';
import { trailOf } from '../../src/game/footprint/trail.ts';
import { draftProposal, headline } from '../../src/proposal/draft.ts';
import { proposalStatus } from '../../src/proposal/summary.ts';
import { book, card, character, scenario } from '@cartagraph/schema/tests/fixtures.ts';

describe('提案', () => {
  it('シーン・キャラクター・手札・足跡を本文に入れる', () => {
    const play = playCard(startAs(scenario(), character), card('peek'));
    const draft = draftProposal(
      play,
      handOf(book, character),
      '  扉をたたく\n詳しく  ',
      trailOf(play, book),
    );
    expect(draft.title).toBe('提案：テスト／はじめ：扉をたたく');
    expect(draft.body).toContain('- 手札：押す（力わざ）、話す（話術）、のぞく（観察）');
    expect(draft.body).toContain('- 足跡：はじめ（のぞく）');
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
  it('題には1行目だけを入れ、30文字を超えたら切る（#202）', () => {
    expect(headline('')).toBe('');
    expect(headline('扉をたたく\n強めに')).toBe('扉をたたく');
    expect(headline('あ'.repeat(30))).toBe('あ'.repeat(30));
    expect(headline('あ'.repeat(31))).toBe(`${'あ'.repeat(30)}…`);
  });
});
