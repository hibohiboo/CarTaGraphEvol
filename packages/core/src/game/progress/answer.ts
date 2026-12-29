import { type Play, currentBeat, birthsOf } from '../play.ts';
import type { Card, Birth } from '../../card/types.ts';
import type { Beat, Outcome, SceneCard, Dealt } from '../../scenario/types.ts';

/** 出てきたカードを出し切ったら、しぼりを外す（#296）。play は、card を出したあとのもの */
export function focusAfter(play: Play, card: Card): string | undefined {
  const scene = currentBeat(play).sceneCards;
  const having = havingIds(play.held, birthsOf(play));
  const isLeft = (from: string) =>
    scene.some(
      (c) => c.after === from && !play.tried.includes(c.card.id) && isOpen(c, play.tried, having),
    );
  if (isLeft(card.id)) return card.id;
  const { focus } = play;
  const inFocus = scene.some((c) => c.after === focus && c.card.id === card.id);
  return focus !== undefined && inFocus && isLeft(focus) ? focus : undefined;
}

export function isOpen(scene: SceneCard, tried: string[], having: string[] = []): boolean {
  if (scene.after !== undefined && !tried.includes(scene.after)) return false;
  const { has = [], lacks = [] } = scene.when ?? {};
  return has.every((id) => having.includes(id)) && !lacks.some((id) => having.includes(id));
}

/** カードが出てくる条件（when）で見るもの */
export const havingIds = (held: Dealt[], births: Birth[]): string[] => [
  ...held.map((h) => h.card.id),
  ...births.map((b) => b.id),
];

/** 応じる順は、ここだけに書く */
export function responder(
  beat: Beat,
  card: Card,
  held = false,
  tried: string[] = [],
  having: string[] = [],
): { outcome: Outcome; at: (string | number)[] } | undefined {
  const i = beat.sceneCards.findIndex((c) => c.card.id === card.id && isOpen(c, tried, having));
  const scene = beat.sceneCards[i];
  if (scene) return { outcome: scene.outcome, at: ['sceneCards', i, 'outcome'] };
  const byCard = beat.byCard[card.id];
  if (byCard) return { outcome: byCard, at: ['byCard', card.id] };
  if (held) return undefined;
  const byKind = beat.byKind[card.kind];
  if (byKind) return { outcome: byKind, at: ['byKind', card.kind] };
  return undefined;
}

export const canAnswer = (beat: Beat, card: Card, held = false): boolean =>
  responder(beat, card, held) !== undefined;
