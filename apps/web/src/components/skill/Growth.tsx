import type { Rise, Skills } from '@cartagraph/core/card/growth.ts';
import { SkillCard } from './SkillCard.tsx';
import { SkillPick } from './SkillPick.tsx';
import './skill.css';

export interface Risen {
  rise: Rise;
  /** 1つを選ぶ技。選び終えたら空 */
  choices: Skills['choices'];
}

/** 結末で、経験点と、レベルが上がった人の新しい技を見せる（#416） */
export function Growth({
  xp,
  risen,
  onPick,
}: {
  /** 前にもらった結末カードなら 0 */
  xp: number;
  risen: Risen[];
  onPick: (who: string, id: string) => void;
}) {
  return (
    <>
      <p className="joined">
        {xp > 0
          ? `全員が、経験点を${String(xp)}もらった。`
          : '前にもらった結末カードなので、経験点は増えない。'}
      </p>
      {risen.length > 0 ? <h2>レベルが上がった</h2> : null}
      {risen.map(({ rise: { who, name, level, hp, learned, swaps }, choices }) => (
        <section key={who} className="growth" aria-label={`${name}のレベル`}>
          <p className="rise-name">
            {name}　レベル {level}
          </p>
          {hp > 0 ? <p className="end-note">HPが{hp}増えた。</p> : null}
          {learned.length > 0 ? (
            <div className="picks skills">
              {learned.map((a) => (
                <SkillCard key={a.id} act={a} />
              ))}
            </div>
          ) : null}
          {swaps ? (
            <p className="end-note">どの術を持っていくかは、冒険者証で入れ替えられる。</p>
          ) : null}
          {choices.length > 0 ? (
            <SkillPick
              name={name}
              acts={choices}
              onPick={(id) => {
                onPick(who, id);
              }}
            />
          ) : null}
        </section>
      ))}
    </>
  );
}
