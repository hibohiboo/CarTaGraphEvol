import type { Skills } from '@cartagraph/core/card/growth.ts';
import { SkillCard } from './SkillCard.tsx';
import { SpareSkills } from './SpareSkills.tsx';
import './skill.css';

/** 冒険者証の、レベルと技能カード。覚えた技がスロットより多ければ、onToggle で入れ替えられる */
export function SkillList({
  skills,
  onToggle,
}: {
  /** 育たない冒険者には無い */
  skills: Skills | undefined;
  onToggle?: ((id: string) => void) | undefined;
}) {
  if (!skills) return null;
  const { level, xp, next, ready, slots, fight, set, rest, swaps } = skills;
  const change = swaps ? onToggle : undefined;
  const full = set.length >= slots;
  return (
    <>
      <p className="license-level">
        レベル {level}　経験点 {xp}
        {ready ? `（レベル${String(level + 1)}に上げられる）` : null}
        {next !== undefined && !ready
          ? `（あと${String(next - xp)}でレベル${String(level + 1)}）`
          : null}
      </p>
      <p className="lbl">
        技能カード{slots > 0 ? `（スロット ${String(set.length)}／${String(slots)}）` : ''}
      </p>
      <div className="picks skills">
        <SkillCard act={fight} />
        {set.map((a) => (
          <SkillCard
            key={a.id}
            act={a}
            {...(change
              ? {
                  chosen: true,
                  onPlay: () => {
                    change(a.id);
                  },
                }
              : {})}
          />
        ))}
      </div>
      {rest.length > 0 ? <SpareSkills rest={rest} full={full} onPut={change} /> : null}
    </>
  );
}
