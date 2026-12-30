import { type Play, currentBeat, birthsOf } from '../play.ts';
import { keepsakesOf, leadIn } from '../../scenario/natures.ts';
import type { Card } from '../../card/types.ts';
import type { Beat, Lead, Outcome, SceneCard, When } from '../../scenario/types.ts';

/** 出てきたカードを出し切ったら、しぼりを外す（#296）。play は、card を出したあとのもの */
export function focusAfter(play: Play, card: Card): string | undefined {
  const scene = currentBeat(play).sceneCards;
  const having = havingOf(play);
  const isLeft = (from: string) =>
    scene.some(
      (c) => c.after === from && !play.tried.includes(c.card.id) && isOpen(c, play.tried, having),
    );
  if (isLeft(card.id)) return card.id;
  const { focus } = play;
  const inFocus = scene.some((c) => c.after === focus && c.card.id === card.id);
  return focus !== undefined && inFocus && isLeft(focus) ? focus : undefined;
}

/** カードが出てくる条件（when）で見るもの */
export interface Having {
  /** 仲間・持ち物のカードと、はじめに選んだ特徴 */
  ids: string[];
  lead: Lead;
  /** 思い出のカード */
  kept: string[];
}

export const havingOf = (play: Play): Having => ({
  ids: [...play.held.map((h) => h.card.id), ...birthsOf(play).map((b) => b.id)],
  lead: leadIn(play),
  kept: keepsakesOf(play).map((k) => k.id),
});

const NOTHING: Having = { ids: [], lead: 'none', kept: [] };

const fits = ({ has = [], lacks = [], lead, kept = [] }: When, having: Having): boolean =>
  (!lead || lead.includes(having.lead)) &&
  has.every((id) => having.ids.includes(id)) &&
  !lacks.some((id) => having.ids.includes(id)) &&
  kept.every((id) => having.kept.includes(id));

export const isOpen = (scene: SceneCard, tried: string[], having = NOTHING): boolean =>
  (scene.after === undefined || tried.includes(scene.after)) && fits(scene.when ?? {}, having);

/** 応じる順は、ここだけに書く */
export function responder(
  beat: Beat,
  card: Card,
  held = false,
  tried: string[] = [],
  having = NOTHING,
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
