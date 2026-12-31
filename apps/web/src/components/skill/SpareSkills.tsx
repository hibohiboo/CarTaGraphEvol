import type { Act } from '@cartagraph/core/card/types.ts';
import { SkillCard } from './SkillCard.tsx';

/** 覚えたが、スロットに入れていない技 */
export function SpareSkills({
  rest,
  full,
  onPut,
}: {
  rest: Act[];
  full: boolean;
  onPut: ((id: string) => void) | undefined;
}) {
  const put = full ? undefined : onPut;
  const help = full
    ? 'スロットの技を押すと外れ、ほかの技を入れられる。'
    : '技を押すと、空いたスロットに入る。';
  return (
    <>
      <p className="lbl">スロットに入れていない技</p>
      <div className="picks skills">
        {rest.map((a) => (
          <SkillCard
            key={a.id}
            act={a}
            chosen={false}
            onPlay={
              put &&
              (() => {
                put(a.id);
              })
            }
          />
        ))}
      </div>
      {onPut ? <p className="end-note">{help}</p> : null}
    </>
  );
}
