import { abilitiesOf, handOf, traitOf } from '@cartagraph/core/card/character.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import type { Dealt, DealtGroup } from '@cartagraph/core/scenario/types.ts';
import { KINDS } from '@cartagraph/schema/card.ts';
import { CardView } from './CardView.tsx';
import './license.css';

interface Props {
  book: CharacterBook;
  character: Character;
  /** 遊んでいる途中なら、いま持っている仲間・持ち物の札（#74） */
  held?: Dealt[];
  /** 遊んでいる途中で、シナリオに傷の限度があれば、いまの傷と限度（#74） */
  wounds?: { hurt: number; limit: number };
}

const HELD_GROUPS: DealtGroup[] = ['仲間', '持ち物'];

/**
 * 冒険者証（キャラクターシート）：名前・生まれ・得意と、能力値（#72）・手札。
 * 遊んでいる途中では、仲間・持ち物と傷も見せる（#74）
 */
export function License({ book, character: ch, held, wounds }: Props) {
  const abilities = abilitiesOf(book, ch);
  return (
    <div className="license">
      <p className="license-top">冒険者証</p>
      <p className="license-name">{ch.name}</p>
      <p className="license-meta">
        生まれ：{traitOf(book.origins, ch.origin).name}　得意：
        {traitOf(book.fortes, ch.forte).name}
      </p>
      <p className="license-abilities">
        {KINDS.map((k) => `${k} ${String(abilities[k] ?? 0)}`).join('　')}
      </p>
      {wounds ? (
        <p className="license-wounds">
          傷 {String(wounds.hurt)}／{String(wounds.limit)}
        </p>
      ) : null}
      <p className="lbl">手札</p>
      <div className="hand">
        {handOf(book, ch).map((c) => (
          <CardView key={c.id} card={c} />
        ))}
      </div>
      {held
        ? HELD_GROUPS.map((g) => (
            <div key={g}>
              <p className="lbl">{g}</p>
              {held.some((d) => d.group === g) ? (
                <div className="hand">
                  {held
                    .filter((d) => d.group === g)
                    .map((d) => (
                      <CardView key={d.card.id} card={d.card} />
                    ))}
                </div>
              ) : (
                <p className="license-none">まだ無い</p>
              )}
            </div>
          ))
        : null}
    </div>
  );
}
