import type { EndCard } from '@cartagraph/schema/game/memory.ts';
import { EndCardView } from '../../../components/card/EndCardView.tsx';
import { xpNote } from '../../../components/skill/act-note.ts';

/** who は冒険者の id */
export function Clears({ who, cards }: { who: string; cards: EndCard[] }) {
  const mine = cards.filter((c) => c.who.includes(who));
  if (mine.length === 0) return null;
  return (
    <>
      <p className="lbl">終えた依頼</p>
      <div className="hand clears">
        {mine.map((c) => (
          <EndCardView
            key={`${c.scenario}:${c.beat}`}
            end={c.end}
            title={c.title}
            note={c.xp && xpNote(c.xp)}
          />
        ))}
      </div>
    </>
  );
}
