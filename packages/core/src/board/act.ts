import { limitTargets } from '../scenario/rules/deadly-check.ts';
import { battleTargets } from '../scenario/rules/battle-check.ts';
import { outcomesOf } from '../scenario/dealt.ts';
import type { Beat, Scenario } from '../scenario/types.ts';

/** 盤の区切り（#237）。上から順に並べる */
export const ACTS = {
  opening: 'オープニング',
  middle: 'ミドル',
  climax: 'クライマックス',
  ending: 'エンディング',
} as const;
export type Act = keyof typeof ACTS;
export const ACT_IDS: Act[] = ['opening', 'middle', 'climax', 'ending'];

/** 場面の種別（#237）。戦闘と結末は、場面の中身から自動で付く */
export const SCENE_TYPES = {
  talk: '会話',
  choice: '選択',
  explore: '探索',
  obstacle: '障害',
  battle: '戦闘',
  end: '結末',
} as const;
export type SceneType = keyof typeof SCENE_TYPES;
/** 選ばなくても付く種別。付かなければ undefined */
export const autoTypeOf = (beat: Beat): 'battle' | 'end' | undefined =>
  beat.end ? 'end' : beat.battle ? 'battle' : undefined;
/** 書く人が選んだ種別を優先し、選んでいなければ自動のもの */
export const sceneTypeOf = (beat: Beat): SceneType | undefined => beat.type ?? autoTypeOf(beat);

/** 場面から場面への行き先 */
export type Steps = Map<string, string[]>;

function stepsOf(s: Scenario, pairs: { from: string; to: string }[]): Steps {
  const ids = Object.keys(s.beats);
  return new Map(
    ids.map((id) => [
      id,
      [...new Set(pairs.flatMap((p) => (p.from === id ? [p.to] : [])))].filter(
        (to) => to !== id && ids.includes(to),
      ),
    ]),
  );
}

/** 札を出した結果と、戦闘の勝敗の行き先。盤では、これを線で結ぶ */
export function pathsOf(s: Scenario): Steps {
  return stepsOf(s, [
    ...outcomesOf(s).flatMap(({ beat, outcome: { to } }) =>
      to === undefined ? [] : [{ from: beat, to }],
    ),
    ...battleTargets(s).map(({ beat, to }) => ({ from: beat, to })),
  ]);
}

/** 倒れたときの行き先も入れたもの。どの場面からも行けるので、線は引かず、並びを決めるのにだけ使う */
function allStepsOf(s: Scenario): Steps {
  const falls = outcomesOf(s).flatMap(({ beat, outcome }) =>
    (outcome.hurt ?? 0) > 0 ? limitTargets(s).map((to) => ({ from: beat, to })) : [],
  );
  const paths = [...pathsOf(s)].flatMap(([from, list]) => list.map((to) => ({ from, to })));
  return stepsOf(s, [...paths, ...falls]);
}

/** 前の場面へ戻る行き先を除いたもの。始まりからたどり、いま通っている道の上の場面へは戻らない */
function forwardOf(s: Scenario): Steps {
  const steps = allStepsOf(s);
  const out: Steps = new Map();
  const visit = (id: string, path: string[]) => {
    if (out.has(id)) return;
    const next = (steps.get(id) ?? []).filter((to) => to !== id && !path.includes(to));
    out.set(id, next);
    for (const to of next) visit(to, [...path, id]);
  };
  visit(s.start, []);
  return out;
}

/** 始まりから、いちばん長い道で何番目か。行けない場面は入らない */
function depthsOf(s: Scenario, forward: Steps): Map<string, number> {
  const depths = new Map<string, number>();
  const push = (id: string, depth: number) => {
    if ((depths.get(id) ?? -1) >= depth) return;
    depths.set(id, depth);
    for (const to of forward.get(id) ?? []) push(to, depth + 1);
  };
  push(s.start, 0);
  return depths;
}

/** ある場面より後の場面 */
function afterOf(id: string | undefined, forward: Steps): Set<string> {
  const after = new Set<string>();
  const visit = (from: string) => {
    for (const to of forward.get(from) ?? []) {
      if (after.has(to)) continue;
      after.add(to);
      visit(to);
    }
  };
  if (id !== undefined) visit(id);
  return after;
}

/**
 * 場面を、区切りごとに、話の順にまとめる。書く人が選ぶのはクライマックスだけ（#237）。
 * 始まりの場面がオープニング、結末とクライマックスより後の場面がエンディング、残りがミドル。
 * 行けない場面は、ミドルのいちばん後ろに置く
 */
export function actsOf(s: Scenario): { act: Act; steps: string[][] }[] {
  const forward = forwardOf(s);
  const depths = depthsOf(s, forward);
  const after = afterOf(s.climax, forward);
  const actOf = (id: string): Act => {
    if (id === s.start) return 'opening';
    if (id === s.climax) return 'climax';
    return s.beats[id]?.end || after.has(id) ? 'ending' : 'middle';
  };
  const ids = Object.keys(s.beats);
  return ACT_IDS.flatMap((act) => {
    const mine = ids.filter((id) => actOf(id) === act);
    const steps = Array.from({ length: ids.length + 1 }, (_, n) =>
      mine.filter((id) => (depths.get(id) ?? ids.length) === n),
    ).filter((step) => step.length > 0);
    return steps.length > 0 ? [{ act, steps }] : [];
  });
}
