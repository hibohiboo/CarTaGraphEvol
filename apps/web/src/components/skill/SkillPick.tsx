import { useState } from 'react';
import type { Act } from '@cartagraph/core/card/types.ts';
import { SkillCard } from './SkillCard.tsx';
import './skill.css';

/** 決めると取り消せないので、選ぶのと決めるのを2段にする（決定 0046） */
export function SkillPick({
  name,
  acts,
  onPick,
}: {
  name: string;
  acts: Act[];
  onPick: (id: string) => void;
}) {
  const [chosen, setChosen] = useState<string>();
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
        この技を覚える
      </button>
    </>
  );
}
