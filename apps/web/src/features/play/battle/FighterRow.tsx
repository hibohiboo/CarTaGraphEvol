import type { Fighter } from '@cartagraph/core/game/battle.ts';

/**
 * 敵の HP の見え方（#115）：数字は見せず、残りが半分・四分の一を切ったら色と言葉が変わる。
 * 鑑定のような札ができたら、数字を見せる道を足す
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
 * 戦う者の1行（#104）：名前と HP。敵は様子の言葉と色だけ（#115）、冒険者側は数字。
 * かばっていれば、そう書く（#109）。カウントは帯（CountTrack）で見せる
 */
export function FighterRow({ f }: { f: Fighter }) {
  const s = f.side === 'foe' ? foeState(f) : undefined;
  return (
    <>
      <span className="who">
        {f.name}
        {f.guarding ? '（かばう）' : null}
      </span>
      {s ? (
        <span className={`foe-state tone-${s.tone}`}>{s.label}</span>
      ) : (
        <span className="nums">
          HP {f.hp}／{f.maxHp}
        </span>
      )}
    </>
  );
}
