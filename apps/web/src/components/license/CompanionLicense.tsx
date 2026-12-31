import type { Met } from '@cartagraph/core/game/party/companions.ts';
import { CardView } from '../card/CardView.tsx';
import { PLAIN_FACES } from '../face/looks.ts';
import { LicenseHead } from './LicenseHead.tsx';
import './license.css';

export function CompanionLicense({ met }: { met: Met }) {
  return (
    <div className="license license-companion">
      <LicenseHead
        top="仲間の冒険者証"
        name={met.companion.name}
        meta={met.companion.text}
        face={met.companion.face}
        arts={PLAIN_FACES}
      />
      <div className="hand">
        {met.cards.map((c) => (
          <CardView key={c.id} card={c} />
        ))}
      </div>
    </div>
  );
}
