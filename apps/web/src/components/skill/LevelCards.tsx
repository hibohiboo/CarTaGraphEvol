import { useState } from 'react';
import { upText } from '@cartagraph/core/card/character.ts';
import type { NextLevel } from '@cartagraph/core/card/growth.ts';
import { CardView } from '../card/CardView.tsx';
import { SkillCard } from './SkillCard.tsx';
import './skill.css';

/** レベルを上げると手に入るカード（#454）。取り消せないので、選ぶのと決めるのを2段にする（決定 0046） */
export function LevelCards({
  next: { card, learned, choices },
  onTake,
}: {
  next: NextLevel;
  /** 手に入れたあとは省く。1枚を選ぶレベルでは、選んだ技の id も渡す */
  onTake?: ((skill?: string) => void) | undefined;
}) {
  const [chosen, setChosen] = useState<string>();
  const choosing = choices.length > 0;
  // 選ばずに全部もらうレベルでは、どれを押しても、全部を選んだことになる
  const play = (id: string) =>
    onTake
      ? {
          ...(chosen === undefined ? {} : { chosen: !choosing || chosen === id }),
          onPlay: () => {
            setChosen(id);
          },
        }
      : {};
  return (
    <>
      <div className="picks skills">
        {card ? (
          <CardView card={card} feature="found" note={upText(card)} {...play(card.id)} />
        ) : null}
        {[...learned, ...choices].map((a) => (
          <SkillCard key={a.id} act={a} {...play(a.id)} />
        ))}
      </div>
      {onTake ? (
        <button
          type="button"
          disabled={chosen === undefined}
          onClick={() => {
            onTake(choosing ? chosen : undefined);
          }}
        >
          手に入れる
        </button>
      ) : null}
    </>
  );
}
