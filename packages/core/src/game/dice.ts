export type Dice = [number, number];

const d6 = (): number => Math.floor(Math.random() * 6) + 1;

export const rollDice = (): Dice => [d6(), d6()];
