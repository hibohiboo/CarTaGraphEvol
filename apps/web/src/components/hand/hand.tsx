import type { ReactNode } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import { answers, isOpen, havingOf } from '@cartagraph/core/game/play.ts';
import type { Beat, Dealt } from '@cartagraph/core/scenario/types.ts';
import { BlankFace } from '../card/BlankFace.tsx';
import { CardView } from '../card/CardView.tsx';
import './hand.css';

/**
 * 手札（#11）の1枚は、ふつうのカードか白紙のカード。
 * カードを選ぶと持ち上がり、「出す」で場に出る（2段にして、押しまちがいで出さない）。上へはじいても出せる。
 */
export type HandItem =
  | {
      type: 'card';
      card: Card;
      /** まとまり（#37・#42）。まとまりごとに分けて並べる。省くと「手札」 */
      group?: HandGroup;
      label?: string;
      /** 上の段の丸い印。省くと種類の印 */
      mark?: string;
      note?: string;
      /** このシーンで新しく出てきたカード（#44）。手札を開いたとき、真ん中に見せる */
      fresh?: boolean;
    }
  | { type: 'blank' };

/** 手札のまとまり。この順に並べる */
export const HAND_GROUPS = ['このシーンのカード', '仲間', '持ち物', '手札'] as const;
export type HandGroup = (typeof HAND_GROUPS)[number];

export const groupOf = (item: HandItem): HandGroup =>
  item.type === 'card' && item.group ? item.group : '手札';

export interface HandProps {
  items: HandItem[];
  onPlay: (item: HandItem) => void;
  /** 手札の左端に、いつも見せておくカード（#197） */
  lead?: ReactNode;
}

/**
 * シーンで持つ手札：このシーンのカード・仲間・持ち物・自分のカード・白紙のカード（#37・#42）。
 * このシーンで使えないカード（もう出したカード・シーンが応じないカード）は、並べない（#74）。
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
  // 出てきていないシーンのカードは、まだ見せない。出てきたカードには、そう書き添える（#44）。
  // 一度出してとどまったシーンのカードは、もう出せないので並べない（#54・#74）
  const scene = beat.sceneCards
    .filter((c) => isOpen(c, tried, havingOf(held)) && !tried.includes(c.card.id))
    .map((c): HandItem => ({
      type: 'card',
      card: c.card,
      group: 'このシーンのカード',
      ...(c.after === undefined ? {} : { note: '新しく出てきた', fresh: true }),
    }));
  // しぼっているときは、そのカードから出てきたカードと白紙のカードだけ（#54）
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
        // パーティーで遊ぶとき（#147）、だれのカードかを書き添える
        const who = owners[card.id];
        return { type: 'card', card, group: '手札', ...(who ? { note: who.join('・') } : {}) };
      }),
    { type: 'blank' },
  ];
};

export const keyOf = (item: HandItem): string => (item.type === 'blank' ? '白紙' : item.card.id);

export const nameOf = (item: HandItem): string =>
  item.type === 'blank' ? '白紙のカード' : item.card.name;

/** 手札の1枚の面 */
export function face(item: HandItem, onSelect: () => void) {
  if (item.type === 'blank') return <BlankFace onPlay={onSelect} />;
  return (
    <CardView
      card={item.card}
      onPlay={onSelect}
      {...(item.label === undefined ? {} : { label: item.label })}
      {...(item.mark === undefined ? {} : { mark: item.mark })}
      {...(item.note === undefined ? {} : { note: item.note })}
    />
  );
}

/** 選んだカードを出すボタンと、選ぶのをやめる「戻す」（#129）。出し方の案内は、ルールブックに書く（#195） */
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
