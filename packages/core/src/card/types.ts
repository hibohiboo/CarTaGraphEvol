/** 札の系統。場面は、出された札の系統か札そのものに応える */
export const KINDS = ['力', '身軽', '知恵', '話術', '観察'] as const;
export type Kind = (typeof KINDS)[number];

export interface Card {
  id: string;
  name: string;
  kind: Kind;
  text: string;
}

/** 生まれ・得意。その札が手札に入る（いまは登録するときにくじで決める、#52） */
export interface Trait {
  id: string;
  name: string;
  text: string;
  cards: string[];
}

/** キャラクターを作るための元データ（data/character.json） */
export interface CharacterBook {
  cards: Record<string, Card>;
  origins: Trait[];
  fortes: Trait[];
  /** だれでも持つ札 */
  common: string[];
  /** 「おまかせ」で選ぶ名前の候補（#52） */
  names: string[];
}

export interface Character {
  name: string;
  origin: string;
  forte: string;
}
