import type { Character } from '@cartagraph/core/card/types.ts';
import type { EndCard } from '@cartagraph/schema/game/memory.ts';
import { KeepsakeView } from '../../../components/card/KeepsakeView.tsx';
import { Clears } from './Clears.tsx';
import { Memories } from './Memories.tsx';

/** 冒険者証の下に置く、これまでの冒険：思い出のカード（#222）・終えた依頼（#211）・冒険の記憶（#205）。番号の無い冒険者には無い */
export function Past({ who: { id, keepsakes }, clears }: { who: Character; clears: EndCard[] }) {
  if (!id) return null;
  return (
    <>
      {keepsakes?.length ? (
        <>
          <p className="lbl">思い出</p>
          <div className="hand keepsakes">
            {keepsakes.map((c) => (
              <KeepsakeView key={c.id} card={c} />
            ))}
          </div>
        </>
      ) : null}
      <Clears who={id} cards={clears} />
      <Memories who={id} />
    </>
  );
}
