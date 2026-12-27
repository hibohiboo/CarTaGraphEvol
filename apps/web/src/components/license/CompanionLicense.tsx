import { countKinds } from '@cartagraph/core/card/character.ts';
import type { Met } from '@cartagraph/core/game/companions.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';
import { CardView } from '../card/CardView.tsx';
import { LicenseHead } from './LicenseHead.tsx';
import './license.css';

export function CompanionLicense({ met }: { met: Met }) {
  const abilities = countKinds(met.cards);
  return (
    <div className="license license-companion">
      <LicenseHead
        top="仲間の冒険者証"
        name={met.companion.name}
        meta={met.companion.text}
        face={met.companion.face}
      />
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
