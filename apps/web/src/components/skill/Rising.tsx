import type { Rise } from '@cartagraph/core/card/growth.ts';
import type { Act } from '@cartagraph/core/card/types.ts';
import { SkillCard } from './SkillCard.tsx';
import { SkillPick } from './SkillPick.tsx';
import './skill.css';

/** レベルが上がった一人の、増えたもの（#416・#454） */
export function Rising({
  rise: { name, hp, power, learned },
  fight,
  choices,
  onPick,
}: {
  rise: Rise;
  fight: Act;
  /** 1つを選ぶ技。選び終えたら空 */
  choices: Act[];
  onPick: (id: string) => void;
}) {
  return (
    <>
      {hp > 0 ? <p className="rise-gain">HPが{hp}増えた。</p> : null}
      {power > 0 ? (
        <>
          <p className="rise-gain">「たたかう」のダメージが{power}増えた。</p>
          <div className="picks skills">
            <SkillCard act={fight} />
          </div>
        </>
      ) : null}
      {/* 続けて選ぶときに、選ぶカードが下へ押し出されないように、選び終えてからまとめて見せる */}
      {choices.length > 0 ? <SkillPick name={name} acts={choices} onPick={onPick} /> : null}
      {choices.length === 0 && learned.length > 0 ? (
        <>
          <p className="rise-gain">新しい技を覚えた。</p>
          <div className="picks skills">
            {learned.map((a) => (
              <SkillCard key={a.id} act={a} />
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}
