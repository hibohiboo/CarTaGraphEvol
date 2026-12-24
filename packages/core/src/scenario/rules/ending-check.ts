import type { Rule, ScenarioWithBook } from '../check.ts';

/** 結末の検査（#211） */
export const endingRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'open-is-end',
    description:
      '話が残る印（open）は、結末の場面にだけ付ける。何度でも受けられる（repeat）シナリオには要らない',
    origin: 211,
    check: ({ scenario: s }) =>
      Object.entries(s.beats).flatMap(([id, b]) => {
        if (!b.open) return [];
        if (!b.end) return [`場面 "${id}" は結末ではないのに、open があります`];
        return s.repeat
          ? [`何度でも受けられるシナリオなので、場面 "${id}" の open は要りません`]
          : [];
      }),
  },
];
