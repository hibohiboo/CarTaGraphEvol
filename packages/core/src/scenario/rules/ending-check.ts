import type { Rule, ScenarioWithBook } from '../check.ts';

/** 結末の検査（#211） */
export const endingRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'open-is-end',
    description: '話が残る印（open）は、結末のシーンにだけ付ける',
    origin: 211,
    check: ({ scenario: s }) =>
      Object.entries(s.beats).flatMap(([id, b]) =>
        b.open && !b.end ? [`シーン "${id}" は結末ではないのに、open があります`] : [],
      ),
  },
];
