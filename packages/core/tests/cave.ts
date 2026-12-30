import { actionCard } from '../src/game/progress/answer.ts';
import bookJson from '../../../data/character.json';
import caveJson from '../../../scenarios/cave.json';
import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { cardOf } from '../src/card/character.ts';
import { currentBeat, type Play } from '../src/game/play.ts';
import { playCard } from '../src/game/progress/card.ts';

export const book = parseCharacterBook(bookJson);
export const cave = parseScenario(caveJson);
export const character = { name: 'リオ', origin: 'mountain', job: 'warrior' };

export const put = (play: Play, id: string, dice?: [number, number]): Play => {
  const scene = currentBeat(play).sceneCards.find((c) => c.card.id === id);
  const card =
    (scene && actionCard(scene, book.features)) ??
    play.held.find((h) => h.card.id === id)?.card ??
    cardOf(book, id);
  return dice ? playCard(play, card, () => dice) : playCard(play, card);
};
