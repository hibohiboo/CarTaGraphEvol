import { jobOf } from '@cartagraph/core/card/character.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { ChoiceCard } from '../card/ChoiceCard.tsx';
import { Portrait } from '../face/Portrait.tsx';
import './place.css';

/**
 * 「パーティー」のカードで開く顔ぶれ（#183・#197）。小さなカードに顔（#193）と名前と職業だけを書いて横一列に並べ、
 * 押すとその人の冒険者証へ（#195）
 */
export function PartyStrip({
  book,
  party,
  onWho,
}: {
  book: CharacterBook;
  /** パーティーの並び。先頭がリーダー */
  party: Character[];
  /** パーティーの at 番目のカードを押したとき */
  onWho: (at: number) => void;
}) {
  return (
    <div className="hand tall party-strip">
      {party.map((ch, at) => (
        <ChoiceCard
          // 名前は同じでもよいので、並びの位置も添えて見分ける
          key={`${String(at)}-${ch.name}`}
          top={at === 0 ? 'リーダー' : `${String(at + 1)}人目`}
          picture={<Portrait face={ch.face} />}
          name={ch.name}
          text={jobOf(book, ch).name}
          onChoose={() => {
            onWho(at);
          }}
        />
      ))}
    </div>
  );
}
