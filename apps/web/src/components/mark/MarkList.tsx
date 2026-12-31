import { MARKS } from './marks.ts';
import './mark.css';

export function MarkList() {
  return (
    <ul className="mark-list">
      {Object.values(MARKS).map(
        (art) =>
          art && (
            <li key={art.label}>
              <img src={art.icon} alt="" aria-hidden />
              {art.label}
            </li>
          ),
      )}
    </ul>
  );
}
