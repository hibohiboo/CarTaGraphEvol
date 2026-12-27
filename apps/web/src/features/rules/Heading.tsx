import { anchorOf, titleOf } from './contents.ts';

export function Heading({ id, level }: { id: string; level: 2 | 3 | 4 }) {
  const H = `h${level}` as const;
  return <H id={anchorOf(id)}>{titleOf(id)}</H>;
}
