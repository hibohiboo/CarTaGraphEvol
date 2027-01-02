import { useState } from 'react';
import type { Fighter } from '@cartagraph/core/game/battle/battle.ts';
import { Modal } from '../../../../components/modal/Modal.tsx';
import type { Sheet } from '../../usePlay.ts';
import { FighterArt } from './FighterArt.tsx';
import { marksOf, comingOf, type Mark } from './marks.ts';
import { SkillRow, SPLIT } from './SkillRow.tsx';
import { Vitals } from './Vitals.tsx';

/** 意味の説明は、印や技を押したときだけ出す（#462） */
export function FighterDetail({
  f,
  art,
  sheet,
  onClose,
}: {
  f: Fighter;
  art: string | undefined;
  sheet: Sheet | undefined;
  onClose: () => void;
}) {
  const [asked, setAsked] = useState<Mark>();
  const coming = comingOf(f);
  const ask = (m: Mark) => {
    setAsked(m.means === asked?.means ? undefined : m);
  };
  return (
    <Modal label={f.name} onClose={onClose}>
      <div className={`fighter-detail${sheet ? ' with-skills' : ''}`}>
        <FighterArt f={f} art={art} />
        <h2>{f.name}</h2>
        <Vitals f={f} sheet={sheet} />
        {f.look && f.hp > 0 ? <p>{f.look}</p> : null}
        {coming ? <p className="coming">次：{coming}</p> : null}
        <p className="detail-marks">
          {marksOf(f).map((m) => (
            <button
              key={m.text}
              type="button"
              aria-pressed={m.means === asked?.means}
              onClick={() => {
                ask(m);
              }}
            >
              {m.text}
            </button>
          ))}
        </p>
        {sheet ? <SkillRow f={f} acts={sheet.acts} asked={asked?.means} onAsk={ask} /> : null}
        <output className="detail-means">
          {asked?.means.split(SPLIT).map((t) => (
            <span key={t}>{t}</span>
          ))}
        </output>
      </div>
    </Modal>
  );
}
