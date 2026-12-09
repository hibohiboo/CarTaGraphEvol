import { kindsOf } from '@cartagraph/core/card/character.ts';
import type { Met } from '@cartagraph/core/game/companions.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';
import { CardView } from '../card/CardView.tsx';
import './license.css';

/** 仲間の冒険者証（#76）：名前・紹介と、その仲間の札、札から数えた能力値 */
export function CompanionLicense({ met }: { met: Met }) {
  const abilities = kindsOf(met.cards);
  return (
    <div className="license license-companion">
      <p className="license-top">仲間の冒険者証</p>
      <p className="license-name">{met.companion.name}</p>
      <p className="license-meta">{met.companion.text}</p>
      <p className="license-abilities">
        {KINDS.map((k) => `${k} ${String(abilities[k] ?? 0)}`).join('　')}
      </p>
      <div className="hand">
        {met.cards.map((c) => (
          <CardView key={c.id} card={c} />
        ))}
      </div>
    </div>
  );
}
