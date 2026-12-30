import { addKeepsakes } from '../card/keepsakes.ts';
import type { Keepsake } from '../card/types.ts';
import { leaderOf } from '../game/party/members.ts';
import type { Play } from '../game/play.ts';
import type { Lead, Nature, Outcome, Scenario } from './types.ts';

export const NATURE_AXES: readonly (readonly [Nature, Nature])[] = [
  ['bold', 'careful'],
  ['heart', 'head'],
  ['dreamer', 'realist'],
];

export const LEADS: readonly Lead[] = [...NATURE_AXES.flat(), 'none'];

export const NATURE_NAMES: Record<Nature, string> = {
  bold: '大胆',
  careful: '慎重',
  heart: '人情派',
  head: '頭脳派',
  dreamer: '夢想家',
  realist: '現実主義',
};

const keptBy = (o: Outcome): Keepsake[] => [
  ...(o.keepsake ?? []),
  ...(o.roll?.failure.keepsake ?? []),
];

/** 思い出のカードの id から、性格のタグを引く */
export type NatureMap = ReadonlyMap<string, Nature>;

export function natureMapOf(scenarios: Scenario[]): NatureMap {
  const byId = new Map<string, Nature>();
  for (const s of scenarios)
    for (const b of Object.values(s.beats))
      for (const { nature, outcome } of b.sceneCards)
        if (nature) for (const k of keptBy(outcome)) byId.set(k.id, nature);
  return byId;
}

const taggedIn = (byId: NatureMap, keepsakes: Keepsake[]): Nature[] =>
  keepsakes.flatMap((k) => byId.get(k.id) ?? []);

/**
 * 性格のタグは冒険者に書かず、残っている思い出のカードから数える。タグを付ける前に遊んだ話も数えられる（決定 0066）。
 * 並びは、思い出のカードを見つけた順
 */
export const naturesOf = (scenarios: Scenario[], keepsakes: Keepsake[] = []): Nature[] =>
  taggedIn(natureMapOf(scenarios), keepsakes);

export const countOf = (natures: Nature[], n: Nature): number =>
  natures.filter((x) => x === n).length;

/**
 * いちばん片寄った組の、多いほう。組の中で同じなら、あとで付いたほう。
 * 組どうしで同じなら、先に付いたほう（あとにすると、話の終わりの報告でいつも決まってしまう）
 */
export function leadOf(natures: Nature[]): Nature | undefined {
  const leads = NATURE_AXES.flatMap(([a, b]) => {
    const gap = countOf(natures, a) - countOf(natures, b);
    const latest = natures.filter((n) => n === a || n === b).at(-1);
    const lead = gap === 0 ? latest : gap > 0 ? a : b;
    return lead ? [{ lead, gap: Math.abs(gap), at: natures.indexOf(lead) }] : [];
  });
  const widest = Math.max(...leads.map((x) => x.gap));
  const tied = leads.filter((x) => x.gap === widest);
  return tied.find((x) => x.at === Math.min(...tied.map((t) => t.at)))?.lead;
}

export const NATURE_WORD = '{ひとこと}';

/** 前の話と、いま遊んでいる話の、両方で選んだ行動から決まる */
export function leadIn(play: Play): Lead {
  const now = (play.keepsakes ?? []).filter((f) => f.by === 0).map((f) => f.card);
  const all = addKeepsakes(leaderOf(play.party).character.keepsakes ?? [], now);
  return leadOf(taggedIn(play.natures, all)) ?? 'none';
}

/** 文の中の {ひとこと} に入れることば。リーダーの性格で決まる */
export const natureWord = (play: Play): string =>
  play.scenario.beats[play.beatId]?.byNature?.[leadIn(play)] ?? '';
