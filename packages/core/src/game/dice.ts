/** 2d6 の出目 */
export type Dice = [number, number];

const d6 = (): number => Math.floor(Math.random() * 6) + 1;

/** 2d6 を振る。判定と戦闘で使う（テストでは出目を決めた関数を渡す） */
export const rollDice = (): Dice => [d6(), d6()];
