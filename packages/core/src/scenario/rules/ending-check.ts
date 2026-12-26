import type { Rule, ScenarioWithBook } from '../check.ts';

/** 結末の検査（#211） */
export const endingRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'open-is-end',
    description: '話が残る印（open）は、結末の場面にだけ付ける',
    origin: 211,
    check: ({ scenario: s }) =>
      Object.entries(s.beats).flatMap(([id, b]) =>
        b.open && !b.end ? [`場面 "${id}" は結末ではないのに、open があります`] : [],
      ),
  },
  {
    id: 'climax-is-scene',
    description: 'クライマックス（climax）は、始まりでも結末でもない、いまある場面にする',
    origin: 237,
    check: ({ scenario: { beats, start, climax } }) =>
      climax === undefined || (climax !== start && beats[climax] && !beats[climax].end)
        ? []
        : [`クライマックス "${climax}" が無いか、始まりか結末の場面です`],
  },
];
