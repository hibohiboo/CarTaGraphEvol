import type { EndCard } from '@cartagraph/schema/game/memory.ts';
import { Clears } from './Clears.tsx';
import { Memories } from './Memories.tsx';

/** 冒険者証の下に置く、これまでの冒険：終えた依頼（#211）と、冒険の記憶（#205）。番号の無い冒険者には無い */
export function Past({ who, clears }: { who: string | undefined; clears: EndCard[] }) {
  if (!who) return null;
  return (
    <>
      <Clears who={who} cards={clears} />
      <Memories who={who} />
    </>
  );
}
