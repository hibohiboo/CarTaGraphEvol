import type { ReactNode } from 'react';
import type { PlayedCard } from '@cartagraph/core/card/types.ts';
import { Talk } from '../../components/talk/Talk.tsx';
import { CreateHand } from './CreateHand.tsx';

export function CreateStep({
  title,
  text,
  cards,
  feature,
  onPut,
  onCancel,
  children,
}: {
  title: string;
  text: string[];
  cards: PlayedCard[];
  feature?: 'born';
  onPut: (id: string) => void;
  onCancel?: (() => void) | undefined;
  children?: ReactNode;
}) {
  return (
    <div className="full-page">
      <section>
        <h1>{title}</h1>
        <Talk lines={text.map((t) => ({ kind: 'line', text: t }))} party={[]} />
        {children}
      </section>
      <CreateHand
        cards={cards}
        {...(feature ? { feature } : {})}
        onPut={(id) => {
          onPut(id);
          window.scrollTo(0, 0);
        }}
        onCancel={onCancel}
      />
    </div>
  );
}
