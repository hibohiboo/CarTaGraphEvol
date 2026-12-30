import type { LogLine } from '@cartagraph/core/game/footprint/log.ts';
import type { TextEdits } from '../edit/useTextEdits.ts';

/** 直しかけの文を当てて、{名前} などを埋める */
export const linesWith = (
  lines: LogLine[],
  fill: (t: string) => string,
  ed: TextEdits,
): LogLine[] => lines.map((l) => ({ ...l, text: fill(ed.edited(l.path) ?? l.text) }));
