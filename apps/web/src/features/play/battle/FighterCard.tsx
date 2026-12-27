import type { Fighter } from '@cartagraph/core/game/battle.ts';
import { iconOf } from './CountIcon.tsx';

/**
 * 敵の HP の見え方（#115）：数字は見せず、残りが半分・四分の一を切ったら色と言葉が変わる。
 * 鑑定のようなカードができたら、数字を見せる道を足す
 */
function foeState(f: Fighter): { label: string; tone: string } {
  const rate = f.hp / f.maxHp;
  if (f.hp <= 0) return { label: '倒れた', tone: 'down' };
  if (rate <= 0.25) return { label: '虫の息', tone: 'low' };
  if (rate <= 0.5) return { label: '傷が深い', tone: 'mid' };
  if (rate < 1) return { label: '傷を負った', tone: 'high' };
  return { label: '無傷', tone: 'full' };
}

/**
 * 戦う者のカード（#104・#115）：白銀比の縦長のカードに、マスと同じ印・名前・HP を書く。
 * 敵の HP は様子の言葉と色だけ、冒険者側は数字。かばっていれば、そう書く（#109）
 */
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
