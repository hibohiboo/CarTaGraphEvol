import { anchorOf, titleOf } from './contents.ts';

/** 目次（contents.ts）にある見出し。文は目次から読む */
export function Heading({ id, level }: { id: string; level: 2 | 3 | 4 }) {
  const H = `h${level}` as const;
  return <H id={anchorOf(id)}>{titleOf(id)}</H>;
}
