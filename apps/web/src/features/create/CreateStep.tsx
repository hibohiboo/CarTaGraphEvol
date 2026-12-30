import type { ReactNode } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import { CreateHand } from './CreateHand.tsx';

export function CreateStep({
  title,
  text,
  cards,
  feature,
  leave = '受付ごっこをやめて、もどる。',
  onPut,
  onCancel,
  children,
}: {
  title: string;
  text: string[];
  cards: Card[];
  feature?: 'born';
  leave?: string | undefined;
  onPut: (id: string) => void;
  onCancel: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="full-page">
      <section>
        <h1>{title}</h1>
        {text.map((t) => (
          <p key={t} className="lead">
            {t}
          </p>
        ))}
        {children}
      </section>
      <CreateHand
        cards={cards}
        {...(feature ? { feature } : {})}
        leave={leave}
        onPut={(id) => {
          onPut(id);
          window.scrollTo(0, 0);
        }}
        onCancel={onCancel}
      />
    </div>
  );
}
