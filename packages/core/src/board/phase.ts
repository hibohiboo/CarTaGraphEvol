import { limitTargets } from '../scenario/rules/deadly-check.ts';
import { battleTargets } from '../scenario/rules/battle-check.ts';
import { splitTargets } from '../scenario/rules/split-check.ts';
import { outcomesOf } from '../scenario/dealt.ts';
import type { Beat, Scenario } from '../scenario/types.ts';

export const PHASES = {
  opening: 'オープニング',
  middle: 'ミドル',
  climax: 'クライマックス',
  ending: 'エンディング',
} as const;
export type Phase = keyof typeof PHASES;
export const PHASE_IDS: Phase[] = ['opening', 'middle', 'climax', 'ending'];

export const SCENE_TYPES = {
  talk: '会話',
  choice: '選択',
  explore: '探索',
  obstacle: '障害',
  battle: '戦闘',
  end: '結末',
} as const;
export type SceneType = keyof typeof SCENE_TYPES;
export const autoTypeOf = (beat: Beat): 'battle' | 'end' | undefined =>
  beat.end ? 'end' : beat.battle ? 'battle' : undefined;
export const sceneTypeOf = (beat: Beat): SceneType | undefined => beat.type ?? autoTypeOf(beat);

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

export function pathsOf(s: Scenario): Steps {
  return stepsOf(s, [
    ...outcomesOf(s).flatMap(({ beat, outcome: { to } }) =>
      to === undefined ? [] : [{ from: beat, to }],
    ),
    ...[...battleTargets(s), ...splitTargets(s)].map(({ beat, to }) => ({ from: beat, to })),
  ]);
}

/** 倒れたときの行き先は、どのシーンからも行けるので、線は引かず、並びを決めるのにだけ使う */
function allStepsOf(s: Scenario): Steps {
  const falls = outcomesOf(s).flatMap(({ beat, outcome }) =>
    (outcome.hurt ?? 0) > 0 ? limitTargets(s).map((to) => ({ from: beat, to })) : [],
  );
  const paths = [...pathsOf(s)].flatMap(([from, list]) => list.map((to) => ({ from, to })));
  return stepsOf(s, [...paths, ...falls]);
}

function forwardStepsOf(s: Scenario): Steps {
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

function longestDepthsOf(s: Scenario, forward: Steps): Map<string, number> {
  const depths = new Map<string, number>();
  const push = (id: string, depth: number) => {
    if ((depths.get(id) ?? -1) >= depth) return;
    depths.set(id, depth);
    for (const to of forward.get(id) ?? []) push(to, depth + 1);
  };
  push(s.start, 0);
  return depths;
}

function afterOf(ids: string[], forward: Steps): Set<string> {
  const after = new Set<string>();
  const visit = (from: string) => {
    for (const to of forward.get(from) ?? []) {
      if (after.has(to)) continue;
      after.add(to);
      visit(to);
    }
  };
  for (const id of ids) visit(id);
  return after;
}

function phaseIn(s: Scenario, forward: Steps): (id: string) => Phase {
  const late = Object.entries(s.beats).flatMap(([id, { phase }]) =>
    phase === 'climax' || phase === 'ending' ? [id] : [],
  );
  const after = afterOf(late, forward);
  return (id) => {
    const beat = s.beats[id];
    if (beat?.phase) return beat.phase;
    if (id === s.start) return 'opening';
    return beat?.end || after.has(id) ? 'ending' : 'middle';
  };
}

export function autoPhaseOf(s: Scenario, id: string): Phase {
  const beat = s.beats[id];
  if (!beat) return 'middle';
  const { phase: _, ...rest } = beat;
  const auto = { ...s, beats: { ...s.beats, [id]: rest } };
  return phaseIn(auto, forwardStepsOf(auto))(id);
}

/** 行けないシーンも、消さずにそのフェイズのいちばん後ろへ置く */
export function phasesOf(s: Scenario): { phase: Phase; steps: string[][] }[] {
  const forward = forwardStepsOf(s);
  const depths = longestDepthsOf(s, forward);
  const phaseOf = phaseIn(s, forward);
  const ids = Object.keys(s.beats);
  return PHASE_IDS.flatMap((phase) => {
    const mine = ids.filter((id) => phaseOf(id) === phase);
    const steps = Array.from({ length: ids.length + 1 }, (_, n) =>
      mine.filter((id) => (depths.get(id) ?? ids.length) === n),
    ).filter((step) => step.length > 0);
    return steps.length > 0 ? [{ phase, steps }] : [];
  });
}
