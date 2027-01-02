import type { Fighter } from '@cartagraph/core/game/battle/battle.ts';
import { iconOf } from '../CountIcon.tsx';
import { FighterArt } from './FighterArt.tsx';
import { comingOf, foeState, marksOf } from './marks.ts';
import './fighter.css';

/** 様子が変わっても大きさが変わらないように、印は絵の上に重ねる（#462） */
export function FighterCard({
  f,
  art,
  turn,
  aimed,
  onPress,
}: {
  f: Fighter;
  art: string | undefined;
  turn: boolean;
  /** 敵だけ */
  aimed?: boolean;
  onPress: () => void;
}) {
  const s = f.side === 'foe' ? foeState(f) : undefined;
  const coming = comingOf(f);
  const cls = ['fighter', f.hp > 0 ? '' : 'is-down', turn ? 'is-turn' : ''];
  return (
    <button
      type="button"
      className={cls.filter(Boolean).join(' ')}
      aria-pressed={aimed}
      onClick={onPress}
    >
      <span className="fighter-top">
        <FighterArt f={f} art={art} />
        {art ? (
          <span className={`count-icon side-${f.side}`} aria-hidden>
            {iconOf(f)}
          </span>
        ) : null}
        <span className="fighter-marks">
          {marksOf(f).map(({ text }) => (
            <span key={text}>{text}</span>
          ))}
        </span>
        {coming ? <span className="coming">{coming}</span> : null}
      </span>
      <span className="who">{f.name}</span>
      {s ? (
        <span className={`foe-state tone-${s.tone}`}>
          <span>{s.label}</span>
        </span>
      ) : (
        <span className="nums">
          HP {Math.max(f.hp, 0)}／{f.maxHp}
        </span>
      )}
    </button>
  );
}
