import type { Card } from '@cartagraph/core/card/types.ts';
import { answers, isOpen, havingOf } from '@cartagraph/core/game/play.ts';
import type { Beat, Dealt } from '@cartagraph/core/scenario/types.ts';
import { BlankFace } from '../card/BlankFace.tsx';
import { ChoiceCard } from '../card/ChoiceCard.tsx';
import { CardView } from '../card/CardView.tsx';
import './hand.css';

/**
 * 手札（#11）の1枚は、ふつうの札か白紙の札。
 * 札を選ぶと持ち上がり、「出す」で場に出る（2段にして、押しまちがいで出さない）。上へはじいても出せる。
 */
export type HandItem =
  | {
      type: 'card';
      card: Card;
      /** まとまり（#37・#42）。まとまりごとに分けて並べる。省くと「手札」 */
      group?: HandGroup;
      label?: string;
      note?: string;
      /** この場面で新しく出てきた札（#44）。手札を開いたとき、真ん中に見せる */
      fresh?: boolean;
    }
  | { type: 'blank' };

/** 行き先の札（#195）：酒場の手札に持つ。系統は無く、アイコンを見せる */
export interface PlaceItem {
  type: 'place';
  id: string;
  name: string;
  icon: string;
}

/** 手札に並べられるもの */
export type AnyItem = HandItem | PlaceItem;

/** 手札のまとまり。この順に並べる */
export const HAND_GROUPS = ['この場面の札', '仲間', '持ち物', '手札'] as const;
export type HandGroup = (typeof HAND_GROUPS)[number];

export const groupOf = (item: AnyItem): HandGroup =>
  item.type === 'card' && item.group ? item.group : '手札';

export interface HandProps<T extends AnyItem = HandItem> {
  items: T[];
  onPlay: (item: T) => void;
  /** 札を選ぶまで、低く持って上を広く見せるか（#21）。省くと低く持つ */
  low?: boolean;
}

/**
 * 場面で持つ手札：この場面の札・仲間・持ち物・自分の札・白紙の札（#37・#42）。
 * この場面で使えない札（もう出した札・場面が応じない札）は、並べない（#74）。
 */
export const handItems = (
  beat: Beat,
  hand: Card[],
  tried: string[],
  held: Dealt[] = [],
  focus?: string,
  owners: Record<string, string[]> = {},
): HandItem[] => {
  const usable = (card: Card, isHeld: boolean) =>
    !tried.includes(card.id) && answers(beat, card, isHeld);
  // 出てきていない場面の札は、まだ見せない。出てきた札には、そう書き添える（#44）。
  // 一度出してとどまった場面の札は、もう出せないので並べない（#54・#74）
  const scene = beat.sceneCards
    .filter((c) => isOpen(c, tried, havingOf(held)) && !tried.includes(c.card.id))
    .map((c): HandItem => ({
      type: 'card',
      card: c.card,
      group: 'この場面の札',
      ...(c.after === undefined ? {} : { note: '新しく出てきた', fresh: true }),
    }));
  // しぼっているときは、その札から出てきた札と白紙の札だけ（#54）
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
        // パーティーで遊ぶとき（#147）、だれの札かを書き添える
        const who = owners[card.id];
        return { type: 'card', card, group: '手札', ...(who ? { note: who.join('・') } : {}) };
      }),
    { type: 'blank' },
  ];
};

export const keyOf = (item: AnyItem): string => {
  if (item.type === 'place') return item.id;
  return item.type === 'blank' ? '白紙' : item.card.id;
};

export const nameOf = (item: AnyItem): string => {
  if (item.type === 'place') return item.name;
  return item.type === 'blank' ? '白紙の札' : item.card.name;
};

/** 手札の1枚の面 */
export function face(item: AnyItem, onSelect: () => void) {
  if (item.type === 'place') {
    return (
      <ChoiceCard
        picture={<img src={item.icon} alt="" aria-hidden draggable={false} />}
        name={item.name}
        onChoose={onSelect}
      />
    );
  }
  if (item.type === 'blank') return <BlankFace onPlay={onSelect} />;
  return (
    <CardView
      card={item.card}
      onPlay={onSelect}
      {...(item.label === undefined ? {} : { label: item.label })}
      {...(item.note === undefined ? {} : { note: item.note })}
    />
  );
}

/** 選んだ札を出すボタンと、選ぶのをやめる「戻す」（#129）。選ぶまでは、出し方の案内だけを小さく出す */
export function playBar<T extends AnyItem>(
  chosen: T | undefined,
  onPlay: (item: T) => void,
  onCancel: () => void,
) {
  if (!chosen) return <p className="hand-hint">札を選ぶか、上へはじいて出す</p>;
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
      {/* 選んだ札を、もう一度押すと出るので、引っ込めるのはこちら（#129） */}
      <button type="button" className="secondary" onClick={onCancel}>
        戻す
      </button>
    </div>
  );
}
