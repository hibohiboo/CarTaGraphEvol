import { useState } from 'react';
import { nextLevelOf, skillsOf, type NextLevel } from '@cartagraph/core/card/growth.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { faceArtOf } from '../../../components/face/faces.ts';
import { Portrait } from '../../../components/face/Portrait.tsx';
import { LevelCards } from '../../../components/skill/LevelCards.tsx';
import './level-up.css';

/** 一人ずつ、レベルを上げてカードを手に入れる。上げるか、経験点をためておくかは、遊ぶ人が決める（#454） */
export function LevelUp({
  book,
  who,
  onRaise,
}: {
  book: CharacterBook;
  who: Character;
  /** 技を選ぶレベルでは、選んだ技の id も渡す */
  onRaise: (skill?: string) => void;
}) {
  const [got, setGot] = useState<NextLevel>();
  const next = nextLevelOf(book, who);
  return (
    <section className="level-up" aria-label={`${who.name}のレベル`}>
      <div className="level-who">
        <Portrait art={faceArtOf(who)} />
        <h2>
          {who.name}
          <br />
          レベル {skillsOf(book, who)?.level}
          {next ? ` → ${String(next.level)}` : null}
        </h2>
      </div>
      {next ? (
        <LevelCards
          key={next.level}
          next={next}
          onTake={(skill) => {
            const picked = next.choices.filter((a) => a.id === skill);
            setGot({ ...next, learned: [...next.learned, ...picked], choices: [] });
            onRaise(skill);
            window.scrollTo(0, 0);
          }}
        />
      ) : null}
      {got && !next ? <LevelCards next={got} /> : null}
    </section>
  );
}
