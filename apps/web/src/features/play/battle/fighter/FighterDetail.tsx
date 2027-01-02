import type { Fighter } from '@cartagraph/core/game/battle/battle.ts';
import { Modal } from '../../../../components/modal/Modal.tsx';
import { FighterArt } from './FighterArt.tsx';
import { comingOf, foeState, marksOf } from './marks.ts';

export function FighterDetail({
  f,
  art,
  onClose,
}: {
  f: Fighter;
  art: string | undefined;
  onClose: () => void;
}) {
  const s = f.side === 'foe' ? foeState(f) : undefined;
  const coming = comingOf(f);
  return (
    <Modal label={f.name} onClose={onClose}>
      <div className="fighter-detail">
        <FighterArt f={f} art={art} />
        <h2>{f.name}</h2>
        {s ? (
          <p className={`foe-state tone-${s.tone}`}>{s.label}</p>
        ) : (
          <p>
            HP {Math.max(f.hp, 0)}／{f.maxHp}
          </p>
        )}
        {coming ? <p className="coming">次：{coming}</p> : null}
        <dl>
          {marksOf(f).map(({ text, means }) => (
            <div key={text}>
              <dt>{text}</dt>
              <dd>{means}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Modal>
  );
}
