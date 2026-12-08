import { applyTextEdits, draftTextPr } from '../src/domain/scenario/edit.ts';

const data = {
  beats: {
    desk: {
      text: ['一つめ', '二つめ'],
      byKind: { 話術: { text: ['応え'], to: 'cart' } },
    },
  },
};

// アプリの中で文を直す（#29）
describe('文を直す', () => {
  it('場面の文と応えの文を直せ、元のデータは変えない', () => {
    const next = applyTextEdits(data, [
      { path: ['beats', 'desk', 'text', 1], before: '二つめ', after: '2つめ' },
      { path: ['beats', 'desk', 'byKind', '話術', 'text', 0], before: '応え', after: '返事' },
    ]);
    expect(next).toEqual({
      beats: {
        desk: { text: ['一つめ', '2つめ'], byKind: { 話術: { text: ['返事'], to: 'cart' } } },
      },
    });
    expect(data.beats.desk.text[1]).toBe('二つめ');
  });
  it('いまの状況の文も直せる（#50）', () => {
    const withSituation = { beats: { desk: { ...data.beats.desk, situation: ['受付'] } } };
    const next = applyTextEdits(withSituation, [
      { path: ['beats', 'desk', 'situation', 0], before: '受付', after: '受付の前' },
    ]);
    expect(next).toEqual({ beats: { desk: { ...data.beats.desk, situation: ['受付の前'] } } });
  });
  it('main で文が変わっていたら止める', () => {
    expect(() =>
      applyTextEdits(data, [{ path: ['beats', 'desk', 'text', 0], before: '前の文', after: 'x' }]),
    ).toThrow('main で変わっています');
  });
  it('文の外（行き先など）や、空の文にはしない', () => {
    expect(() =>
      applyTextEdits(data, [
        { path: ['beats', 'desk', 'byKind', '話術', 'to'], before: 'cart', after: 'x' },
      ]),
    ).toThrow('直せる文の場所ではありません');
    expect(() =>
      applyTextEdits(data, [{ path: ['beats', 'desk', 'text', 0], before: '一つめ', after: ' ' }]),
    ).toThrow('空の文');
  });
  it('PR の本文に、前と後を並べる', () => {
    const pr = draftTextPr('冒険者試験', [
      { path: ['beats', 'desk', 'text', 0], before: '一つめ', after: '1つめ' },
    ]);
    expect(pr.title).toBe('「冒険者試験」の文を直す（アプリから）');
    expect(pr.body).toContain('前：一つめ');
    expect(pr.body).toContain('後：1つめ');
  });
});
