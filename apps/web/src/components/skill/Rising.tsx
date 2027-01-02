import type { Rise, Skills } from '@cartagraph/core/card/growth.ts';
import { SkillCard } from './SkillCard.tsx';
import { SkillPick } from './SkillPick.tsx';
import './skill.css';

/** レベルが上がった一人の、増えたもの（#416・#454） */
export function Rising({
  rise: { name, hp, power, learned },
  choices,
  onPick,
}: {
  rise: Rise;
  /** 1つを選ぶ技。選び終えたら空 */
  choices: Skills['choices'];
  onPick: (id: string) => void;
}) {
  return (
    <>
      {hp > 0 ? <p className="rise-gain">HPが{hp}増えた。</p> : null}
      {power > 0 ? <p className="rise-gain">「たたかう」のダメージが{power}増えた。</p> : null}
      {learned.length > 0 ? (
        <>
          <p className="rise-gain">新しい技を覚えた。</p>
          <div className="picks skills">
            {learned.map((a) => (
              <SkillCard key={a.id} act={a} />
            ))}
          </div>
        </>
      ) : null}
      {choices.length > 0 ? <SkillPick name={name} acts={choices} onPick={onPick} /> : null}
    </>
  );
}
