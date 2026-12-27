import bookJson from '../../../data/character.json';
import caveJson from '../../../scenarios/cave.json';
import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { cardOf } from '../src/card/character.ts';
import { currentBeat, playCard, type Play } from '../src/game/play.ts';

/** 本物のカードと洞窟の実地試験で試すテストの、共通の見本（気づき #58・足跡 #106） */
export const book = parseCharacterBook(bookJson);
export const cave = parseScenario(caveJson);
export const character = { name: 'リオ', origin: 'mountain', job: 'warrior' };

/** そのシーンのシーンのカード・配られたカード・自分のカードから、id でカードを出す */
export const put = (play: Play, id: string, dice?: [number, number]): Play => {
  const card =
    currentBeat(play).sceneCards.find((c) => c.card.id === id)?.card ??
    play.held.find((h) => h.card.id === id)?.card ??
    cardOf(book, id);
  return dice ? playCard(play, card, () => dice) : playCard(play, card);
};
