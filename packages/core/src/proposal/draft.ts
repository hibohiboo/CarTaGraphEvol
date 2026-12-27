import type { Card } from '../card/types.ts';
import { characterLines } from '../game/members.ts';
import { currentBeat, type Play } from '../game/play.ts';
import { trailText, type TrailScene } from '../game/trail.ts';

export interface IssueDraft {
  title: string;
  body: string;
}

/** Issue の題に入れる、書いた文の1行目。30文字を超えたら切って「…」を付ける */
export function headline(text: string): string {
  const head = text.split('\n')[0] ?? '';
  return head.length > 30 ? `${head.slice(0, 30)}…` : head;
}

/** 遊んでいるシーンから、提案の Issue の中身を作る。足跡はシーンごとにまとめて書く（#106） */
export function draftProposal(
  play: Play,
  hand: Card[],
  wish: string,
  trail: TrailScene[],
): IssueDraft {
  const trimmed = wish.trim();
  const beat = currentBeat(play);
  const meta = JSON.stringify({ scenario: play.scenario.id, beat: play.beatId });
  return {
    title: `提案：${play.scenario.title}／${beat.title}：${headline(trimmed)}`,
    body: [
      '## したいこと',
      '',
      trimmed,
      '',
      '## どこで',
      '',
      `- シナリオ：${play.scenario.title}（${play.scenario.id}）`,
      `- シーン：${beat.title}（${play.beatId}）`,
      ...characterLines(play),
      `- 手札：${hand.map((c) => `${c.name}（${c.kind}）`).join('、')}`,
      `- 足跡：${trailText(trail)}`,
      '',
      `<!-- cartagraph-proposal ${meta} -->`,
    ].join('\n'),
  };
}
