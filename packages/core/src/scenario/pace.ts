import type { Beat } from './types.ts';

/** 結末には状況が無く、戦闘では敵の手番の知らせのあとに描写が出てしまう（#316） */
export const canPace = (b: Beat): boolean => !b.end && !b.battle;
