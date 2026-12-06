/**
 * 選択肢の出どころ。
 * - 'seed'：作者が最初から置いたもの
 * - 数値：その番号の Issue（遊んだ人の提案）から生まれたもの
 */
export type Origin = 'seed' | number;

export interface Choice {
  label: string;
  to: string;
  from: Origin;
}

export interface Scene {
  text: string[];
  choices: Choice[];
  /** 結末の場面。選択肢を持たない */
  end?: boolean;
}

export interface Scenario {
  id: string;
  title: string;
  start: string;
  scenes: Record<string, Scene>;
}
