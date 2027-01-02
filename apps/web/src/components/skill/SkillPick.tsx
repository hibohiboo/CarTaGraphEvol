import { useState } from 'react';
import type { Act } from '@cartagraph/core/card/types.ts';
import { SkillCard } from './SkillCard.tsx';
import './skill.css';

/** 決めると取り消せないので、選ぶのと決めるのを2段にする（決定 0046） */
export function SkillPick({
  name,
  acts,
  label,
  onPick,
}: {
  name: string;
  acts: Act[];
  /** 決めるボタンの文字 */
  label: string;
  onPick: (id: string) => void;
}) {
  const [pushed, setChosen] = useState<string>();
  // 続けて選ぶとき、前に選んだ技が残らないように
  const chosen = acts.some((a) => a.id === pushed) ? pushed : undefined;
  return (
    <>
      <p className="end-note">{name}が覚える技を、1つ選ぶ。</p>
      <div className="picks skills">
        {acts.map((a) => (
          <SkillCard
            key={a.id}
            act={a}
            {...(chosen === undefined ? {} : { chosen: a.id === chosen })}
            onPlay={() => {
              setChosen(a.id);
            }}
          />
        ))}
      </div>
      <button
        type="button"
        disabled={chosen === undefined}
        onClick={() => {
          if (chosen !== undefined) onPick(chosen);
        }}
      >
        {label}
      </button>
    </>
  );
}
