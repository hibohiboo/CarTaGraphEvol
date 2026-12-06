import type { Choice, Scenario, Scene } from './scenario/types.ts';

/** 1回の遊びの状態。足跡は、通った場面と選んだ選択肢の列 */
export interface Play {
  scenario: Scenario;
  sceneId: string;
  footprints: { sceneId: string; choice?: string }[];
}

export function startPlay(scenario: Scenario): Play {
  return { scenario, sceneId: scenario.start, footprints: [{ sceneId: scenario.start }] };
}

export function currentScene(play: Play): Scene {
  const scene = play.scenario.scenes[play.sceneId];
  if (!scene) throw new Error(`場面 "${play.sceneId}" がありません`);
  return scene;
}

export function choose(play: Play, choice: Choice): Play {
  const footprints = play.footprints.map((f, i) =>
    i === play.footprints.length - 1 ? { ...f, choice: choice.label } : f,
  );
  return { ...play, sceneId: choice.to, footprints: [...footprints, { sceneId: choice.to }] };
}
