import type { Face } from '@cartagraph/core/card/types.ts';
import { ChoiceCard } from '../card/ChoiceCard.tsx';
import { Portrait } from '../face/Portrait.tsx';
import './license.css';

/** だれの冒険者証を見るかを、顔のカードで切り替える（#195）。1人だけなら出さない */
export function LicenseSwitch({
  people,
  at,
  onPick,
}: {
  people: { top: string; name: string; face?: Face | undefined }[];
  at: number;
  onPick: (at: number) => void;
}) {
  if (people.length < 2) return null;
  return (
    <div className="tall license-switch">
      {people.map((p, i) => (
        <ChoiceCard
          // 名前は同じでもよいので、並びの位置も添えて見分ける
          key={`${String(i)}-${p.name}`}
          top={p.top}
          picture={<Portrait face={p.face} />}
          name={p.name}
          chosen={i === at}
          onChoose={() => {
            onPick(i);
          }}
        />
      ))}
    </div>
  );
}
