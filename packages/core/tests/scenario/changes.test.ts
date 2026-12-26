import { describe, expect, it } from 'vitest';
import { ending, scenario } from '@cartagraph/schema/tests/fixtures.ts';
import {
  changesOf,
  copyScenario,
  draftScenarioPr,
  hasChanges,
  isNewScenarioId,
  leadsTo,
  withoutBeat,
} from '../../src/scenario/changes.ts';
import { withBeat } from '../../src/scenario/write.ts';

describe('「書く」でしたこと（#168）', () => {
  it('足した場面と、中身の変わった場面だけを、直した場面として数える', () => {
    const s = scenario();
    const b = s.beats.b;
    if (!b) throw new Error('b');
    const after = withBeat(withBeat(s, 'b', { ...b, title: '新しい題' }), 'c', ending());
    expect(changesOf(s, after)).toEqual({ beats: ['b', 'c'], removed: [], head: false });
    expect(hasChanges(changesOf(s, s))).toBe(false);
  });
  it('消した場面と、題・ひとことの直しも数える', () => {
    const s = withBeat(scenario(), 'c', ending());
    const after = { ...withoutBeat(s, 'c'), summary: '新しいひとこと' };
    expect(changesOf(s, after)).toEqual({ beats: [], removed: ['c'], head: true });
  });
  it('種別だけ、雰囲気だけの直しも、PR にできる（#187）', () => {
    const s = scenario();
    expect(hasChanges(changesOf(s, { ...s, kind: 'hunt' }))).toBe(true);
    expect(hasChanges(changesOf(s, { ...s, moods: ['共闘'] }))).toBe(true);
  });
  it('見出しだけの直しも、PR の本文に書く（#187）', () => {
    const pr = draftScenarioPr('テスト', { beats: [], removed: [], head: true });
    expect(pr.body).toContain('題・ひとこと・種別・雰囲気・クライマックスのどれかを直した。');
  });
  it('始まりの場面は消さない', () => {
    const s = scenario();
    expect(withoutBeat(s, 'a')).toBe(s);
  });
  it('コピーしたシナリオは、直していなくても PR にできる。PR の題に元のシナリオを書く', () => {
    const s = scenario();
    const copy = copyScenario(s, 'trial', '試しの道');
    const c = changesOf(s, copy);
    expect(c).toEqual({ copyOf: 'テスト', beats: [], removed: [], head: true });
    expect(hasChanges(c)).toBe(true);
    expect(draftScenarioPr(copy.title, c).title).toBe(
      '「試しの道」を「テスト」のコピーから作る（アプリの「書く」から）',
    );
  });
  it('隠した依頼（#218）のコピーは、隠さない', () => {
    expect(copyScenario({ ...scenario(), hidden: true }, 'trial', '試し')).not.toHaveProperty(
      'hidden',
    );
  });
  it('PR の本文に、直した場面と消した場面を書く', () => {
    const pr = draftScenarioPr('テスト', { beats: ['a', 'c'], removed: ['d'], head: false });
    expect(pr.title).toBe('「テスト」を直す（アプリの「書く」から）');
    expect(pr.body).toContain('直した場面：\n- `a`\n- `c`');
    expect(pr.body).toContain('消した場面：\n- `d`');
  });
  it('新しいシナリオの id は、英小文字で始まる英小文字・数字・ハイフンで、まだ無いもの', () => {
    expect(isNewScenarioId(['exam'], 'exam-2')).toBe(true);
    expect(isNewScenarioId(['exam'], 'exam')).toBe(false);
    expect(isNewScenarioId(['exam'], 'Exam2')).toBe(false);
  });
  it('場面へ行く結果を、場面の題と札で並べる', () => {
    expect(leadsTo(scenario(), 'b')).toEqual(['はじめの場面の札「進む」', 'はじめの系統 力']);
  });
});
