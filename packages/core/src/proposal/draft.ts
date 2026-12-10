import type { Card } from '../card/types.ts';
import { currentBeat, type Play } from '../game/play.ts';
import { trailText, type TrailScene } from '../game/trail.ts';

export interface IssueDraft {
  title: string;
  body: string;
}

/** 遊んでいる場面から、提案の Issue の中身を作る。足跡は場面ごとにまとめて書く（#106） */
export function draftProposal(
  play: Play,
  hand: Card[],
  wish: string,
  trail: TrailScene[],
): IssueDraft {
  const trimmed = wish.trim();
  const head = trimmed.split('\n')[0] ?? '';
  const short = head.length > 30 ? `${head.slice(0, 30)}…` : head;
  const beat = currentBeat(play);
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
      `- キャラクター：${play.character.name}（生まれ ${play.character.origin}・職業 ${play.character.job}）`,
      `- 手札：${hand.map((c) => `${c.name}（${c.kind}）`).join('、')}`,
      `- 足跡：${trailText(trail)}`,
      '',
      `<!-- cartagraph-proposal ${meta} -->`,
    ].join('\n'),
  };
}
