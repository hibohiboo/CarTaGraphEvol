import type { NextLevel } from '@cartagraph/core/card/growth.ts';
import { SkillCard } from './SkillCard.tsx';
import { SkillPick } from './SkillPick.tsx';
import './skill.css';

/** 次のレベルに上げると、増えるもの（#416・#454） */
export function Rising({
  next: { rise, fight, choices },
  onRaise,
}: {
  next: NextLevel;
  onRaise: (skill?: string) => void;
}) {
  const { name, level, hp, power, learned } = rise;
  const label = `レベル${String(level)}に上げる`;
  return (
    <>
      <p className="rise-gain">レベル{level}に上げると</p>
      {hp > 0 ? <p>HPが{hp}増える。</p> : null}
      {power > 0 ? (
        <>
          <p>「たたかう」のダメージが{power}増える。</p>
          <div className="picks skills">
            <SkillCard act={fight} />
          </div>
        </>
      ) : null}
      {learned.length > 0 ? (
        <>
          <p>新しい技を覚える。</p>
          <div className="picks skills">
            {learned.map((a) => (
              <SkillCard key={a.id} act={a} />
            ))}
          </div>
        </>
      ) : null}
      {choices.length > 0 ? (
        <SkillPick name={name} acts={choices} label={label} onPick={onRaise} />
      ) : (
        <button
          type="button"
          onClick={() => {
            onRaise();
          }}
        >
          {label}
        </button>
      )}
    </>
  );
}
