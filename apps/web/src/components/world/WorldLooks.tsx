import type { WorldCard } from '@cartagraph/core/world/world.ts';
import { looksOf } from './arts.ts';
import './art.css';

/** 台詞で選べる表情。無いカードでは、何も出さない（#396） */
export function WorldLooks({ card }: { card: Pick<WorldCard, 'id'> }) {
  const looks = looksOf(card);
  if (looks.length === 0) return null;
  return (
    <>
      <p className="lbl">表情</p>
      <ul className="world-looks">
        {looks.map(({ label, icon }) => (
          <li key={label}>
            <img src={icon} alt="" aria-hidden />
            {label}
          </li>
        ))}
      </ul>
    </>
  );
}
