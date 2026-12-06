import type { Scenario } from './types.ts';

export interface Problem {
  rule: string;
  message: string;
}

export interface ScenarioRule {
  id: string;
  /** 何を守るか */
  description: string;
  /** なぜ生まれたか（Issue 番号） */
  origin: number;
  check: (s: Scenario) => string[];
}

/**
 * シナリオの検査。ルールを足すときは、出どころの Issue 番号を必ず書く。
 * 一覧はアプリの「ルール」に出る（ここが正）。
 */
export const scenarioRules: ScenarioRule[] = [
  {
    id: 'start-exists',
    description: '始まりの場面が、場面の中にある',
    origin: 1,
    check: (s) => (s.scenes[s.start] ? [] : [`始まりの場面 "${s.start}" がありません`]),
  },
  {
    id: 'choice-target-exists',
    description: '選択肢の行き先の場面がある',
    origin: 1,
    check: (s) =>
      Object.entries(s.scenes).flatMap(([id, scene]) =>
        scene.choices
          .filter((c) => !s.scenes[c.to])
          .map((c) => `場面 "${id}" の「${c.label}」の行き先 "${c.to}" がありません`),
      ),
  },
  {
    id: 'reachable',
    description: 'どの場面も、始まりからたどり着ける',
    origin: 1,
    check: (s) => {
      const seen = new Set<string>();
      const queue = [s.start];
      for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
        if (seen.has(id)) continue;
        seen.add(id);
        for (const c of s.scenes[id]?.choices ?? []) queue.push(c.to);
      }
      return Object.keys(s.scenes)
        .filter((id) => !seen.has(id))
        .map((id) => `場面 "${id}" に、始まりからたどり着けません`);
    },
  },
  {
    id: 'no-dead-end',
    description: '結末でない場面には選択肢があり、結末の場面には選択肢が無い',
    origin: 1,
    check: (s) =>
      Object.entries(s.scenes).flatMap(([id, scene]) => {
        if (scene.end && scene.choices.length > 0) return [`結末の場面 "${id}" に選択肢があります`];
        if (!scene.end && scene.choices.length === 0)
          return [`場面 "${id}" は結末ではないのに、選択肢がありません`];
        return [];
      }),
  },
  {
    id: 'choice-has-origin',
    description: "選択肢の出どころは 'seed' か、提案の Issue 番号（1以上の整数）",
    origin: 1,
    check: (s) =>
      Object.entries(s.scenes).flatMap(([id, scene]) =>
        scene.choices
          .filter((c) => c.from !== 'seed' && !(Number.isInteger(c.from) && c.from >= 1))
          .map(
            (c) =>
              `場面 "${id}" の「${c.label}」の出どころ ${String(c.from)} が、Issue 番号になっていません`,
          ),
      ),
  },
];

export function checkScenario(s: Scenario): Problem[] {
  return scenarioRules.flatMap((r) => r.check(s).map((message) => ({ rule: r.id, message })));
}
