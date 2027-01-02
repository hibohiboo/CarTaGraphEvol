import type { Battle, Beat, Scenario } from '../types.ts';

/** 戦闘だけを試すページ。アプリと、プレビューのコメントが使う（#460） */
export const BATTLE_HASH = '#/battle';

const endOf = (title: string): Beat => ({
  title,
  text: [],
  sceneCards: [],
  byCard: {},
  byKind: {},
  end: true,
});

const ENDS = { win: endOf('勝った'), lose: endOf('負けた'), flee: endOf('逃げた') };

function only(s: Scenario, id: string, beat: Beat, battle: Battle): Scenario {
  const ends = {
    win: 'win',
    lose: 'lose',
    ...(battle.flee === undefined ? {} : { flee: 'flee' }),
  };
  return {
    ...s,
    id: `${s.id}/${id}`,
    start: id,
    beats: { ...ENDS, [id]: { ...beat, battle: { foes: battle.foes, ...ends } } },
  };
}

/** その話の戦闘を、1つずつ、前後の無い話にしたもの。気づきから作り直せるように、id で引ける（#460） */
export const battlesIn = (s: Scenario): Scenario[] =>
  Object.entries(s.beats).flatMap(([id, beat]) =>
    beat.battle ? [only(s, id, beat, beat.battle)] : [],
  );

export const scenarioById = (all: Scenario[], id: string): Scenario | undefined =>
  all.find((s) => s.id === id) ?? all.flatMap(battlesIn).find((s) => s.id === id);
