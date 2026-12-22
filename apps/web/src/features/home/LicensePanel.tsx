import type { CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import { License } from '../../components/license/License.tsx';
import type { Roster } from '../../lib/roster.ts';

/**
 * 酒場で開く冒険者証：パーティーの全員を、リーダーから順に並べる（遊んでいる途中の冒険者証と同じ）。顔はここで変えられる（#193）。
 * 名簿から外せるのはリーダーだけなので、ボタンはリーダーの冒険者証のすぐ下に置く（#132）
 */
export function LicensePanel({
  book,
  roster,
  onFace,
  onRemove,
}: {
  book: CharacterBook;
  roster: Roster;
  /** 名簿の i 番目の顔を変える */
  onFace: (i: number, face: Face) => void;
  onRemove: () => void;
}) {
  return (
    <div className="license-panel">
      {roster.party.map((i, at) => {
        const ch = roster.list[i];
        if (!ch) return null;
        return (
          <div key={`${String(i)}-${ch.name}`}>
            <License
              book={book}
              character={ch}
              onFace={(f) => {
                onFace(i, f);
              }}
            />
            {at === 0 ? (
              <button type="button" className="secondary" onClick={onRemove}>
                {ch.name}を名簿から外す
              </button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
