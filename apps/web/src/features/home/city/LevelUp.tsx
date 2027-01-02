import { useState } from 'react';
import { jobOf } from '@cartagraph/core/card/character.ts';
import { nextLevelOf, skillsOf } from '@cartagraph/core/card/growth.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { bonusOf, startingGear } from '@cartagraph/core/game/party/gear.ts';
import { faceArtOf } from '../../../components/face/faces.ts';
import { Portrait } from '../../../components/face/Portrait.tsx';
import { Rising } from '../../../components/skill/Rising.tsx';
import { SkillList } from '../../../components/skill/SkillList.tsx';
import './level-up.css';

/** 一人の、レベルを上げると増えるものを見せる。上げるか、経験点をためておくかは、遊ぶ人が決める（#454） */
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
  // 上げた直後は、まず今の姿を見せる。続けて押しても、2つ上がらない
  const [raised, setRaised] = useState(false);
  const next = nextLevelOf(book, who);
  const skills = skillsOf(book, who);
  const hp = jobOf(book, who).hp + bonusOf(startingGear(book, who)).hp;
  return (
    <section className="level-up" aria-label={`${who.name}のレベル`}>
      <div className="level-who">
        <Portrait art={faceArtOf(who)} />
        <h2>
          {who.name}
          <br />
          レベル {skills?.level}　HP {hp}
        </h2>
      </div>
      {next && !raised ? (
        <Rising
          next={next}
          onRaise={(skill) => {
            setRaised(true);
            onRaise(skill);
            window.scrollTo(0, 0);
          }}
        />
      ) : (
        <>
          {raised ? <p className="rise-gain">レベルが上がった。</p> : null}
          <SkillList skills={skills} />
          {next ? (
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setRaised(false);
                window.scrollTo(0, 0);
              }}
            >
              レベル{next.rise.level}も見る
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}
