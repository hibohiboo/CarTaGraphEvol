import { nextMoveOf, type Fighter } from '@cartagraph/core/game/battle/battle.ts';
import { guardOf } from '@cartagraph/core/game/battle/effects.ts';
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

/** 次に来る大技。予告のある技だけを出す（#455） */
const comingOf = (f: Fighter): string | undefined => {
  const next = f.side === 'foe' && f.done ? nextMoveOf(f) : undefined;
  return next?.sign && next.name;
};

/** 敵の守りは、技を選ぶのに要るので、数で見せる（#416） */
function marksOf(f: Fighter): string[] {
  if (f.hp <= 0) return [];
  const marks: [unknown, string][] = [
    [f.side === 'foe' && f.armor, `守り${String(guardOf(f))}`],
    [f.blinded, '目くらみ'],
    [f.side === 'foe' && f.hindered && !f.blinded, '足止め'],
    [f.ward, '引きつけ'],
    [f.dodging, '見切り'],
    [f.guarding && !f.ward && !f.dodging, f.key.startsWith('pc') ? '引きつけ' : 'かばう'],
  ];
  return marks.flatMap(([on, text]) => (on ? [text] : []));
}

export function FighterCard({ f }: { f: Fighter }) {
  const coming = f.hp > 0 ? comingOf(f) : undefined;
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
      {coming ? (
        <span className="coming">
          次：
          <wbr />
          {coming}
        </span>
      ) : null}
      {marksOf(f).map((text) => (
        <span key={text} className="guarding">
          {text}
        </span>
      ))}
    </>
  );
}
