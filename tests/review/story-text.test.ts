import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { expect, it } from 'vitest';
import { readJson } from '../../scripts/repo-files.ts';
import { storyText } from '../../scripts/review/story-text.ts';

const book = parseCharacterBook(readJson('data/character.json'), 'data/character.json');
const barn = parseScenario(readJson('scenarios/barn.json'));

it('描写・行動・失敗の結果は出し、遊ぶ人に見えない目的・終わる条件は出さない', () => {
  const text = storyText(barn, book);
  const beats = Object.values(barn.beats);
  for (const beat of beats) {
    expect(text).toContain(beat.title);
    for (const card of beat.sceneCards) {
      expect(text).toContain(card.card.text);
      for (const line of card.outcome.roll?.failure.text ?? []) expect(text).toContain(line);
    }
  }
  for (const hidden of beats.flatMap((b) => [b.aim, b.until]))
    if (hidden) expect(text).not.toContain(hidden);
  expect(text).not.toMatch(/[{}]/);
});

it('人によって変わることばは、全部の形を出す', () => {
  const rain = parseScenario(readJson('scenarios/rain.json'));
  const text = storyText(rain, book);
  const words = Object.values(rain.beats).flatMap((b) => Object.values(b.byNature ?? {}));
  expect(words.length).toBeGreaterThan(1);
  for (const word of words) expect(text).toContain(word);
});
