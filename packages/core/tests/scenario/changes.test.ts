import { describe, expect, it } from 'vitest';
import { ending, scenario } from '@cartagraph/schema/tests/fixtures.ts';
import {
  changesOf,
  copyScenario,
  draftScenarioPr,
  hasChanges,
  isNewScenarioId,
  outcomesLeadingTo,
  withoutBeat,
} from '../../src/scenario/changes.ts';
import { withBeat } from '../../src/scenario/write.ts';

describe('「シナリオ編集」でしたこと（#168）', () => {
  it('足したシーンと、中身の変わったシーンだけを、直したシーンとして数える', () => {
    const s = scenario();
    const b = s.beats.b;
    if (!b) throw new Error('b');
    const after = withBeat(withBeat(s, 'b', { ...b, title: '新しい題' }), 'c', ending());
    expect(changesOf(s, after)).toEqual({ beats: ['b', 'c'], removed: [], head: false });
    expect(hasChanges(changesOf(s, s))).toBe(false);
  });
  it('消したシーンと、題・ひとことの直しも数える', () => {
    const s = withBeat(scenario(), 'c', ending());
    const after = { ...withoutBeat(s, 'c'), summary: '新しいひとこと' };
    expect(changesOf(s, after)).toEqual({ beats: [], removed: ['c'], head: true });
  });
  it('種別だけ、雰囲気だけの直しも、PR にできる（#187）', () => {
    const s = scenario();
    expect(hasChanges(changesOf(s, { ...s, kind: 'hunt' }))).toBe(true);
    expect(hasChanges(changesOf(s, { ...s, moods: ['共闘'] }))).toBe(true);
  });
  it('依頼の説明だけの直しも、PR の本文に書く（#187）', () => {
    const pr = draftScenarioPr('テスト', { beats: [], removed: [], head: true });
    expect(pr.body).toContain('シナリオ名・ひとこと・依頼の種別・雰囲気のどれかを直した。');
  });
  it('GM 向けの概要と背景だけの直しも、依頼の説明とは分けて数え、PR の本文に書く（#431）', () => {
    const s = scenario();
    const c = changesOf(s, { ...s, gm: { background: ['執事は知っている'] } });
    expect(c).toEqual({ beats: [], removed: [], head: false, gm: true });
    expect(hasChanges(c)).toBe(true);
    const { body } = draftScenarioPr('テスト', c);
    expect(body).toContain('GM 向けの概要か背景を直した。');
    expect(body).not.toContain('依頼の種別');
  });
  it('始まりのシーンは消さない', () => {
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
      '「試しの道」を「テスト」のコピーから作る（アプリの「シナリオ編集」から）',
    );
  });
  it('隠した依頼（#218）のコピーは、隠さない', () => {
    expect(copyScenario({ ...scenario(), hidden: true }, 'trial', '試し')).not.toHaveProperty(
      'hidden',
    );
  });
  it('PR の本文に、直したシーンと消したシーンを書く', () => {
    const pr = draftScenarioPr('テスト', { beats: ['a', 'c'], removed: ['d'], head: false });
    expect(pr.title).toBe('「テスト」を直す（アプリの「シナリオ編集」から）');
    expect(pr.body).toContain('直したシーン：\n- `a`\n- `c`');
    expect(pr.body).toContain('消したシーン：\n- `d`');
  });
  it('新しいシナリオの id は、英小文字で始まる英小文字・数字・ハイフンで、まだ無いもの', () => {
    expect(isNewScenarioId(['exam'], 'exam-2')).toBe(true);
    expect(isNewScenarioId(['exam'], 'exam')).toBe(false);
    expect(isNewScenarioId(['exam'], 'Exam2')).toBe(false);
  });
  it('シーンへ行く結果を、シーンの題とカードで並べる', () => {
    expect(outcomesLeadingTo(scenario(), 'b')).toEqual([
      'はじめの行動カード「進む」',
      'はじめの種類 力わざ',
    ]);
  });
});
