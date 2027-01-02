import type { Fighter } from '@cartagraph/core/game/battle/battle.ts';
import type { Sheet } from '../../usePlay.ts';
import { foeState } from './marks.ts';

/** 敵は、HP を数で見せない（#115） */
export function Vitals({ f, sheet }: { f: Fighter; sheet: Sheet | undefined }) {
  if (f.side === 'foe') {
    const s = foeState(f);
    return <p className={`foe-state tone-${s.tone}`}>{s.label}</p>;
  }
  return (
    <p>
      HP {Math.max(f.hp, 0)}／{f.maxHp}
      {sheet && sheet.maxMp > 0 ? `　MP ${String(sheet.mp)}／${String(sheet.maxMp)}` : ''}
    </p>
  );
}
