import type { Card } from '../card/types.ts';
import { currentBeat, type Play } from '../game/play.ts';

export interface IssueDraft {
  title: string;
  body: string;
}

/** 遊んでいる場面から、提案の Issue の中身を作る */
export function draftProposal(play: Play, hand: Card[], wish: string): IssueDraft {
  const trimmed = wish.trim();
  const head = trimmed.split('\n')[0] ?? '';
  const short = head.length > 30 ? `${head.slice(0, 30)}…` : head;
  const beat = currentBeat(play);
  const steps = play.footprints.map((f) => `${f.beatId}:${f.card.name}`).join(' → ');
  const meta = JSON.stringify({ scenario: play.scenario.id, beat: play.beatId });
  return {
    title: `提案：${play.scenario.title}／${beat.title}：${short}`,
    body: [
      '## したいこと',
      '',
      trimmed,
      '',
      '## どこで',
      '',
      `- シナリオ：${play.scenario.title}（${play.scenario.id}）`,
      `- 場面：${beat.title}（${play.beatId}）`,
      `- キャラクター：${play.character.name}（生まれ ${play.character.origin}・得意 ${play.character.forte}）`,
      `- 手札：${hand.map((c) => `${c.name}（${c.kind}）`).join('、')}`,
      `- 足跡：${steps || 'まだ札を出していない'}`,
      '',
      `<!-- cartagraph-proposal ${meta} -->`,
    ].join('\n'),
  };
}
