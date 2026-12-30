import type { Kind } from '@cartagraph/core/card/types.ts';
import { Glyph } from '../glyph/Glyph.tsx';

/** born は、はじめに選ぶ特徴。種類を持たない（#376） */
export type FeatureFace = 'born' | 'found';

export function Marks({
  kind,
  mark,
  feature,
}: {
  kind: Kind;
  mark: string | undefined;
  feature: FeatureFace | undefined;
}) {
  if (mark !== undefined) return <i>{mark}</i>;
  if (!feature) return <Glyph of={kind} />;
  return (
    <>
      <Glyph of="特徴" />
      {feature === 'found' ? <Glyph of={kind} alone /> : null}
    </>
  );
}
