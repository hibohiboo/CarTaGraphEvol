import type { ComponentProps, ReactNode } from 'react';
import { Marks } from './Marks.tsx';

/** 種類も特徴も見出しも無ければ、行ごと出さない（#389） */
export function CardTop({ label, ...marks }: ComponentProps<typeof Marks> & { label: ReactNode }) {
  const name = marks.feature ? '特徴' : marks.kind;
  if (!name && !label) return null;
  return (
    <span className="card-top">
      <Marks {...marks} />
      {label ?? name}
    </span>
  );
}
