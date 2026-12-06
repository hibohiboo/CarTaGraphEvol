import { PROPOSAL_LABEL, REPO } from './config.ts';
import type { Card } from './card/types.ts';
import { currentBeat, type Play } from './game.ts';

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

const API = `https://api.github.com/repos/${REPO.owner}/${REPO.name}`;

/** トークンが無いときの予備：中身を書き込んだ新規 Issue の画面の URL */
export function newIssueUrl(draft: IssueDraft): string {
  const q = new URLSearchParams({ title: draft.title, body: draft.body, labels: PROPOSAL_LABEL });
  return `https://github.com/${REPO.owner}/${REPO.name}/issues/new?${q.toString()}`;
}

export async function postProposal(
  draft: IssueDraft,
  token: string,
): Promise<{ number: number; html_url: string }> {
  const res = await fetch(`${API}/issues`, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({ ...draft, labels: [PROPOSAL_LABEL] }),
  });
  if (!res.ok) throw new Error(`送れませんでした（${String(res.status)}）`);
  const data: unknown = await res.json();
  if (!isObject(data) || typeof data.number !== 'number' || typeof data.html_url !== 'string') {
    throw new Error('送ったあとの返事が読めませんでした');
  }
  return { number: data.number, html_url: data.html_url };
}

export interface ProposalSummary {
  number: number;
  title: string;
  html_url: string;
  state: 'open' | 'closed';
  state_reason: string | null;
}

/** 提案の一覧。公開リポジトリなのでトークン無しで読める */
export async function listProposals(): Promise<ProposalSummary[]> {
  const q = new URLSearchParams({ labels: PROPOSAL_LABEL, state: 'all', per_page: '50' });
  const res = await fetch(`${API}/issues?${q.toString()}`, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) throw new Error(`読めませんでした（${String(res.status)}）`);
  const data: unknown = await res.json();
  if (!Array.isArray(data)) throw new Error('一覧が読めませんでした');
  return data.flatMap((d: unknown) => {
    const p = toProposalSummary(d);
    return p ? [p] : [];
  });
}

/** GitHub の Issue の返事から、一覧に要るところだけを取り出す。形が違うものは捨てる */
export function toProposalSummary(d: unknown): ProposalSummary | undefined {
  if (
    !isObject(d) ||
    typeof d.number !== 'number' ||
    typeof d.title !== 'string' ||
    typeof d.html_url !== 'string' ||
    (d.state !== 'open' && d.state !== 'closed')
  ) {
    return undefined;
  }
  return {
    number: d.number,
    title: d.title,
    html_url: d.html_url,
    state: d.state,
    state_reason: typeof d.state_reason === 'string' ? d.state_reason : null,
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

/** 一覧での状態の呼び方 */
export function proposalStatus(p: ProposalSummary): string {
  if (p.state === 'open') return '未対応';
  return p.state_reason === 'not_planned' ? '見送り' : '反映済み';
}
