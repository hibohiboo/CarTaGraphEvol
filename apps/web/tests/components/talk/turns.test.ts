import { toneOf, turnsOf } from '../../../src/components/talk/turns.ts';

const line = (text: string) => ({ kind: 'line' as const, text });

describe('会話の並び（#392）', () => {
  it('台詞は話した人、ほかの文は GM が話す。続けて話せば、1つにまとまる', () => {
    const turns = turnsOf([line('夜。'), line('風。'), line('トト：「なあ。……行くぞ」')], 'リオ');
    expect(turns).toEqual([
      { side: 'gm', who: 'GM', said: [{ text: '夜。' }, { text: '風。' }] },
      { side: 'other', who: 'トト', said: [{ text: 'なあ。……行くぞ' }] },
    ]);
  });
  it('（）の表情は、名前に出さず、表情が変わったら吹き出しも分ける（#396）', () => {
    const lines = ['ネル：「はい」', 'ネル（笑顔）：「どうぞ」'].map((text) => ({
      kind: 'line' as const,
      text,
    }));
    expect(turnsOf(lines, 'リオ').map(({ who, look }) => [who, look])).toEqual([
      ['ネル', undefined],
      ['ネル', '笑顔'],
    ]);
  });
  it('［］の感情マークは、表情の絵とは別に付けられる（#401）', () => {
    const lines = ['ネル（驚き）［びっくり］：「え」', '旅の人［♪］：「…」'].map(line);
    expect(turnsOf(lines, 'リオ').map(({ who, look, mark }) => [who, look, mark])).toEqual([
      ['ネル', '驚き', 'びっくり'],
      ['旅の人', undefined, '♪'],
    ]);
  });
  it('文の途中の台詞と、依頼書の「…」は、語りのまま', () => {
    const lines = [line('トトが「王冠だ」と言った。'), line('「とりかえして ください」')];
    expect(turnsOf(lines, '').map((t) => t.who)).toEqual(['GM']);
  });
  it('出したカードは、出した人のもの。分からなければリーダー', () => {
    const put = { kind: 'put' as const, text: '頼む', more: '頭を下げる。' };
    expect(turnsOf([put, { ...put, by: 'カイ' }], 'リオ')).toEqual([
      { side: 'me', who: 'リオ', said: [{ put: '頼む', text: '頭を下げる。' }] },
      { side: 'me', who: 'カイ', said: [{ put: '頼む', text: '頭を下げる。' }] },
    ]);
  });
  it('パーティーの人の台詞は、出したカードと同じ側に出す（#421）', () => {
    const lines = [line('酒場の主人：「頼むよ」'), line('セナ［汗］：「はい」')];
    const turns = turnsOf(lines, 'ガレス', ['ガレス', 'セナ']);
    expect(turns.map(({ side, who, mark }) => [side, who, mark])).toEqual([
      ['other', '酒場の主人', undefined],
      ['ours', 'セナ', '汗'],
    ]);
  });
  it('ごっこ遊び時代に出てくる人は、色で見分けられる', () => {
    const names = ['ネル', 'トト', 'ネルの母さん', 'トトの父さん', '旅の人', '猟師'];
    expect(new Set(names.map(toneOf)).size).toBe(names.length);
  });
});
