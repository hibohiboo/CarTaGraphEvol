import type { Rule, ScenarioWithBook } from '../check.ts';
import type { Scenario } from '../types.ts';

export function battleTargets(s: Scenario): { beat: string; end: string; to: string }[] {
  return Object.entries(s.beats).flatMap(([beat, b]) => {
    if (!b.battle) return [];
    const { win, lose, flee, dead = {}, wiped } = b.battle;
    const extra = [
      { beat, end: '勝ち（だれか死亡）', to: dead.win },
      { beat, end: '負け（だれか死亡）', to: dead.lose },
      { beat, end: '逃げた（だれか死亡）', to: dead.flee },
      { beat, end: '全滅', to: wiped },
    ];
    return [
      { beat, end: '勝ち', to: win },
      { beat, end: '負け', to: lose },
      ...(flee === undefined ? [] : [{ beat, end: '逃げた', to: flee }]),
      ...extra.flatMap(({ to, ...x }) => (to === undefined ? [] : [{ ...x, to }])),
    ];
  });
}

export const battleRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'battle-has-no-cards',
    description:
      '戦闘のシーンには、行動カードも結果も置かない。戦闘の中では技を出し、勝敗で先へ進む',
    origin: 102,
    check: ({ scenario: s }) =>
      Object.entries(s.beats)
        .filter(
          ([, b]) =>
            b.battle !== undefined &&
            (b.sceneCards.length > 0 ||
              Object.keys(b.byCard).length > 0 ||
              Object.keys(b.byKind).length > 0),
        )
        .map(([id]) => `戦闘のシーン "${id}" に、行動カードか結果があります`),
  },
  {
    id: 'plain-move-last',
    description:
      '敵と仲間の行動は、いつでも出せるもの（once も every も無い）を、いちばん下に1つだけ書く。上から見て出せる最初の1つをするので、その下の行動は出ない',
    origin: 455,
    check: ({ scenario: s }) =>
      [
        ...Object.values(s.beats).flatMap((b) => b.battle?.foes ?? []),
        ...Object.values(s.companions ?? {}).flatMap(({ name, battle, command }) =>
          battle && !command ? [{ name, moves: battle.moves }] : [],
        ),
      ].flatMap(({ name, moves }) => {
        const plain = moves.findIndex((m) => !m.once && m.every === undefined);
        return plain === moves.length - 1
          ? []
          : [`「${name}」の行動は、いつでも出せるものを、いちばん下に1つだけ書いてください`];
      }),
  },
  {
    id: 'guarded-foe-look',
    description:
      '受けるダメージが減る敵（guard）には、かたそうだと分かる見た目（look）を書く。画面には、数も印も出ないため',
    origin: 462,
    check: ({ scenario: s }) =>
      Object.values(s.beats)
        .flatMap((b) => b.battle?.foes ?? [])
        .filter((f) => f.guard !== undefined && !f.look?.trim())
        .map((f) => `「${f.name}」は受けるダメージが減るのに、見た目（look）がありません`),
  },
  {
    id: 'battle-not-end',
    description: '結末のシーンでは、戦闘をしない',
    origin: 102,
    check: ({ scenario: s }) =>
      Object.entries(s.beats)
        .filter(([, b]) => b.battle !== undefined && b.end === true)
        .map(([id]) => `結末のシーン "${id}" に、戦闘があります`),
  },
  {
    id: 'command-needs-battle',
    description: '指示する仲間（command）には、戦う力（battle）を書く',
    origin: 109,
    check: ({ scenario: s }) =>
      Object.entries(s.companions ?? {})
        .filter(([, c]) => c.command === true && c.battle === undefined)
        .map(([id]) => `仲間 "${id}" は指示できるのに、戦う力（battle）がありません`),
  },
];
