import type { TrailCard } from '@cartagraph/core/game/footprint/trail.ts';
import { CardView } from '../card/CardView.tsx';

export function PlayedCard({ card, roll }: Pick<TrailCard, 'card' | 'roll'>) {
  const word = roll?.ok ? '成功' : '失敗';
  return (
    <div className="trail-card tall">
      <CardView
        card={card}
        label={
          roll ? (
            <abbr className={roll.ok ? 'trail-ok' : 'trail-ng'} title={word}>
              {roll.ok ? '○' : '✕'}
            </abbr>
          ) : (
            ''
          )
        }
      />
    </div>
  );
}
