import { describe, expect, it } from 'vitest';
import { drawCharacter, handOf, normalizeName, randomName } from '../src/domain/card/character.ts';
import { answers, currentBeat, fillText, playCard, startPlay } from '../src/domain/game/play.ts';
import { draftProposal } from '../src/domain/proposal/draft.ts';
import { proposalStatus, toProposalSummary } from '../src/domain/proposal/summary.ts';
import { book, character, scenario } from './fixtures.ts';

const card = (id: string) => {
  const c = book.cards[id];
  if (!c) throw new Error(id);
  return c;
};

describe('キャラクター', () => {
  it('手札は、生まれ・得意・共通の札', () => {
    expect(handOf(book, character).map((c) => c.id)).toEqual(['push', 'talk', 'peek']);
  });
  it('名前は前後の空白を除いて1〜10文字（見た目の1文字で数える）', () => {
    expect(normalizeName('  リオ ')).toBe('リオ');
    expect(normalizeName('   ')).toBeUndefined();
    expect(normalizeName('👨‍👩‍👧'.repeat(10))).toBe('👨‍👩‍👧'.repeat(10));
    expect(normalizeName('あ'.repeat(11))).toBeUndefined();
  });
  it('名前だけで作ると、生まれと得意はくじで決まる（#52）', () => {
    expect(drawCharacter(book, 'リオ', () => 0)).toEqual(character);
  });
  it('おまかせの名前は、候補から選ぶ（#52）', () => {
    expect(randomName(book, () => 0.99)).toBe('テラス');
  });
  it('文の {名前}・{生まれ}・{得意} を置き換える', () => {
    expect(fillText('{名前}は{生まれ}の出、得意は{得意}', book, character)).toBe(
      'リオは村の出、得意は歌',
    );
  });
});

describe('札を出す', () => {
  it('系統に応える結果があれば、その行き先へ進み、足跡に残る', () => {
    const next = playCard(startPlay(scenario(), character), card('push'));
    expect(next.beatId).toBe('b');
    expect(next.last?.outcome.text).toEqual(['押し通った']);
    expect(next.footprints.map((f) => f.card.id)).toEqual(['push']);
  });
  it('札そのものへの応えは、系統より先に効く。行き先が無ければとどまり、その札はもう出せない', () => {
    const next = playCard(startPlay(scenario(), character), card('talk'));
    expect(next.beatId).toBe('a');
    expect(next.last?.outcome.text).toEqual(['話した']);
    expect(next.tried).toEqual(['talk']);
  });
  it('どれにも当たらない札は、何も変わらない（画面では出せない）', () => {
    const next = playCard(startPlay(scenario(), character), card('peek'));
    expect(next.beatId).toBe('a');
    expect(next.last?.outcome.text).toEqual(['それでは、何も変わらなかった。']);
  });
  it('場面の札で進むと、出せなかった札の記録は消える', () => {
    const s = scenario();
    let play = playCard(startPlay(s, character), card('peek'));
    const go = currentBeat(play).sceneCards[0]?.card;
    if (!go) throw new Error('場面の札が無い');
    play = playCard(play, go);
    expect(play.beatId).toBe('b');
    expect(play.tried).toEqual([]);
  });
});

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

// 応えの無い自分の札は出せない（#37）
const beat = () => currentBeat(startPlay(scenario(), character));

describe('出せる札', () => {
  it('札への応え・系統への応えがある札は出せる', () => {
    expect(answers(beat(), card('talk'))).toBe(true);
    expect(answers(beat(), card('push'))).toBe(true);
  });
  it('どの応えにも当たらない札は出せない', () => {
    expect(answers(beat(), card('peek'))).toBe(false);
  });
});
