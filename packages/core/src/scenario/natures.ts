import { addKeepsakes } from '../card/keepsakes.ts';
import type { Keepsake } from '../card/types.ts';
import { leaderOf } from '../game/party/members.ts';
import type { Play } from '../game/play.ts';
import { keepsakesIn } from './dealt.ts';
import type { Beat, EpithetKey, Lead, Nature, Outcome, Scenario } from './types.ts';

export const NATURE_AXES = [
  ['bold', 'careful'],
  ['heart', 'head'],
  ['dreamer', 'realist'],
] as const satisfies readonly (readonly [Nature, Nature])[];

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

type Axis = readonly [Nature, Nature];

/** 組の中の多いほう。同じなら、あとで付いたほう */
function poleOf(natures: Nature[], [a, b]: Axis): { pole: Nature; gap: number } | undefined {
  const gap = countOf(natures, a) - countOf(natures, b);
  const latest = natures.filter((n) => n === a || n === b).at(-1);
  const pole = gap === 0 ? latest : gap > 0 ? a : b;
  return pole && { pole, gap: Math.abs(gap) };
}

/**
 * いちばん片寄った組の、多いほう。
 * 組どうしで同じなら、先に付いたほう（あとにすると、話の終わりの報告でいつも決まってしまう）
 */
export function leadOf(natures: Nature[]): Nature | undefined {
  const leads = NATURE_AXES.flatMap((axis) => poleOf(natures, axis) ?? []);
  const widest = Math.max(...leads.map((x) => x.gap));
  const tied = leads.filter((x) => x.gap === widest).map((x) => natures.indexOf(x.pole));
  return natures[Math.min(...tied)];
}

/** リーダーが、前の話と、いま遊んでいる話で見つけた思い出のカード */
export const keepsakesOf = (play: Play): Keepsake[] =>
  addKeepsakes(
    leaderOf(play.party).character.keepsakes ?? [],
    (play.keepsakes ?? []).filter((f) => f.by === 0).map((f) => f.card),
  );

/** 前の話と、いま遊んでいる話の、両方で選んだ行動から決まる */
export const leadIn = (play: Play): Lead =>
  leadOf(taggedIn(play.natures, keepsakesOf(play))) ?? 'none';

/** タグが1つも無い組は、quiet にする。手札だけで進んだ人にも、二つ名が付く */
const sideOf = <A extends Nature, B extends Nature>(
  natures: Nature[],
  axis: readonly [A, B],
  quiet: A | B,
): A | B => axis.find((n) => n === poleOf(natures, axis)?.pole) ?? quiet;

const [MOVE, TOUCH, SIGHT] = NATURE_AXES;

const epithetKey = (natures: Nature[]): EpithetKey =>
  `${sideOf(natures, MOVE, 'careful')}-${sideOf(natures, TOUCH, 'heart')}-${sideOf(natures, SIGHT, 'realist')}`;

/** 二つ名の理由。組ごとに、多いほうのタグが最初に付いた思い出を、見つけた順に並べる */
export function reasonsOf(byId: NatureMap, keepsakes: Keepsake[]): Keepsake[] {
  const natures = taggedIn(byId, keepsakes);
  const poles = NATURE_AXES.flatMap((axis) => poleOf(natures, axis)?.pole ?? []);
  const first = poles.flatMap((n) => keepsakes.find((k) => byId.get(k.id) === n) ?? []);
  return keepsakes.filter((k) => first.includes(k));
}

/** 二つ名も冒険者に書かず、思い出のカードから決める。二つ名の付く話を終えるまでは無い（#378） */
export function epithetOf(scenarios: Scenario[], keepsakes: Keepsake[] = []): string | undefined {
  const ids = new Set(keepsakes.map((k) => k.id));
  const ended = scenarios.filter((s) => keepsakesIn(s).some((k) => ids.has(k.id)));
  const [names] = ended.flatMap((s) => Object.values(s.beats).flatMap((b) => b.epithets ?? []));
  return names?.[epithetKey(naturesOf(scenarios, keepsakes))];
}

export const NATURE_WORD = '{ひとこと}';
export const EPITHET_WORD = '{二つ名}';
export const REASONS_WORD = '{思い出}';

/** 文の中の {ひとこと} に入れることば。リーダーの性格で決まる */
export const natureWord = (play: Play): string =>
  play.scenario.beats[play.beatId]?.byNature?.[leadIn(play)] ?? '';

/** 文の中の {…} と、そこに入れることば */
export type Words = Record<string, string>;

/** 台詞の中に入れるので、文の中のかぎかっこは『』にする */
const readBy = (reader: Beat['reader'], text: string): string =>
  reader
    ? text.replaceAll(reader.name, reader.self).replaceAll('「', '『').replaceAll('」', '』')
    : text;

export function wordsOf(play: Play): Words {
  const { epithets, reader } = play.scenario.beats[play.beatId] ?? {};
  const have = keepsakesOf(play);
  return {
    [NATURE_WORD]: natureWord(play),
    [EPITHET_WORD]: epithets?.[epithetKey(taggedIn(play.natures, have))] ?? '',
    [REASONS_WORD]: reasonsOf(play.natures, have)
      .map((k) => `——${readBy(reader, k.text)}`)
      .join('\n'),
  };
}

export const fillWords = (text: string, words: Words): string =>
  Object.entries(words).reduce((t, [word, value]) => t.replaceAll(word, value), text);
