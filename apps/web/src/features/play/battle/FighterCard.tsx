import type { Fighter } from '@cartagraph/core/game/battle/battle.ts';
import { iconOf } from './CountIcon.tsx';

/** 数字は見せず、色と言葉で伝える（#115） */
function foeState(f: Fighter): { label: string; tone: string } {
  const rate = f.hp / f.maxHp;
  if (f.hp <= 0) return { label: '倒れた', tone: 'down' };
  if (rate <= 0.25) return { label: '虫の息', tone: 'low' };
  if (rate <= 0.5) return { label: '傷が深い', tone: 'mid' };
  if (rate < 1) return { label: '傷を負った', tone: 'high' };
  return { label: '無傷', tone: 'full' };
}

export function FighterCard({ f }: { f: Fighter }) {
  const s = f.side === 'foe' ? foeState(f) : undefined;
  return (
    <>
      <span className={`count-icon side-${f.side}`} aria-hidden>
        {iconOf(f)}
      </span>
      <span className="who">{f.name}</span>
      {s ? (
        <span className={`foe-state tone-${s.tone}`}>{s.label}</span>
      ) : (
        <span className="nums">
          HP {Math.max(f.hp, 0)}／{f.maxHp}
        </span>
      )}
      {f.guarding ? <span className="guarding">かばう</span> : null}
    </>
  );
}
