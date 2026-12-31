import type { Birth, Card, CharacterBook, PlayedCard } from '@cartagraph/core/card/types.ts';
import {
  actionCard,
  canAnswer,
  type Having,
  isOpen,
} from '@cartagraph/core/game/progress/answer.ts';
import type { Beat, Dealt, SceneCard } from '@cartagraph/core/scenario/types.ts';
import { BlankFace } from '../card/BlankFace.tsx';
import { CardView } from '../card/CardView.tsx';
import type { FeatureFace } from '../card/Marks.tsx';
import './hand.css';

/** 押しまちがいで出さないように、選ぶのと出すのを2段にする */
export type HandItem =
  | {
      type: 'card';
      card: PlayedCard;
      /** 省くと「手札」 */
      group?: HandGroup;
      label?: string;
      /** 省くと、種類のアイコン */
      mark?: string;
      feature?: FeatureFace;
      note?: string;
      /** このシーンで新しく出てきたカード。手札を開いたとき、真ん中に見せる */
      fresh?: boolean;
    }
  | { type: 'blank' };

/** この順に並べる */
export const HAND_GROUPS = ['このシーンの行動', '仲間', '持ち物', '手札'] as const;
export type HandGroup = (typeof HAND_GROUPS)[number];

export const groupOf = (item: HandItem): HandGroup =>
  item.type === 'card' && item.group ? item.group : '手札';

export interface HandProps {
  items: HandItem[];
  onPlay: (item: HandItem) => void;
  /** カードを選んでいなくても、説明の文まで読める大きさで開いておく */
  wide?: boolean;
  /** 1回押すだけで出すカード。取り返しがつくものだけにする（決定 0046） */
  isQuick?: (item: HandItem) => boolean;
}

const noteOf = (c: SceneCard, born: string | undefined) => {
  if (c.after !== undefined) return { note: '新しく出てきた', fresh: true };
  return born ? { note: born } : {};
};

/** このシーンで使えないカードは、並べない（#74） */
export const handItems = (
  beat: Beat,
  hand: Card[],
  tried: string[],
  held: Dealt[] = [],
  focus?: string,
  owners: Record<string, string[]> = {},
  births: Birth[] = [],
  having: Omit<Having, 'ids'> = { lead: 'none', kept: [], here: [] },
  features: string[] = [],
  known: CharacterBook['features'] = {},
): HandItem[] => {
  const ids = [...held.map((h) => h.card.id), ...births.map((b) => b.id)];
  const bornFor = (c: SceneCard) => births.find((b) => c.when?.has?.includes(b.id))?.name;
  const usable = (card: Card, isHeld: boolean) =>
    !tried.includes(card.id) && canAnswer(beat, card, isHeld);
  // 一度出してとどまった行動カードは、もう出せないので並べない（#54）
  const scene = beat.sceneCards
    .filter((c) => isOpen(c, tried, { ...having, ids }) && !tried.includes(c.card.id))
    .map((c): HandItem => ({
      type: 'card',
      card: actionCard(c, known),
      group: 'このシーンの行動',
      ...(c.outcome.grant ? { feature: 'found' } : {}),
      ...noteOf(c, bornFor(c)),
    }));
  if (focus !== undefined) {
    const opened = beat.sceneCards.filter((c) => c.after === focus).map((c) => c.card.id);
    return [
      ...scene.filter((it) => it.type === 'card' && opened.includes(it.card.id)),
      { type: 'blank' },
    ];
  }
  return [
    ...scene,
    ...held
      .filter((d) => usable(d.card, true))
      .map((d): HandItem => ({ type: 'card', card: d.card, group: d.group })),
    ...hand
      .filter((card) => usable(card, false))
      .map((card): HandItem => {
        const who = owners[card.id];
        return {
          type: 'card',
          card,
          group: '手札',
          ...(features.includes(card.id) ? { feature: 'found' } : {}),
          ...(who ? { note: who.join('・') } : {}),
        };
      }),
    { type: 'blank' },
  ];
};

export const keyOf = (item: HandItem): string => (item.type === 'blank' ? '白紙' : item.card.id);

export const nameOf = (item: HandItem): string =>
  item.type === 'blank' ? '白紙のカード' : item.card.name;

export function cardFace(item: HandItem, onSelect: () => void) {
  if (item.type === 'blank') return <BlankFace onPlay={onSelect} />;
  return (
    <CardView
      card={item.card}
      onPlay={onSelect}
      {...(item.label === undefined ? {} : { label: item.label })}
      {...(item.mark === undefined ? {} : { mark: item.mark })}
      {...(item.feature === undefined ? {} : { feature: item.feature })}
      {...(item.note === undefined ? {} : { note: item.note })}
    />
  );
}

/** 出し方の案内は、ルールブックに書く（#195） */
export function playBar(
  chosen: HandItem | undefined,
  onPlay: (item: HandItem) => void,
  onCancel: () => void,
) {
  if (!chosen) return null;
  return (
    <div className="hand-play">
      <button
        type="button"
        onClick={() => {
          onPlay(chosen);
        }}
      >
        「{nameOf(chosen)}」を出す
      </button>
      {/* 選んだカードを、もう一度押すと出るので、引っ込めるのはこちら（#129） */}
      <button type="button" className="secondary" onClick={onCancel}>
        戻す
      </button>
    </div>
  );
}
