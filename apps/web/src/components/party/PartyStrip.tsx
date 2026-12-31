import { jobOf } from '@cartagraph/core/card/character.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { ChoiceCard } from '../card/ChoiceCard.tsx';
import { faceArtOf } from '../face/faces.ts';
import { Portrait } from '../face/Portrait.tsx';
import './place.css';

export function PartyStrip({
  book,
  party,
  onWho,
}: {
  book: CharacterBook;
  /** 先頭がリーダー */
  party: Character[];
  onWho: (at: number) => void;
}) {
  return (
    <div className="hand tall party-strip">
      {party.map((ch, at) => (
        <ChoiceCard
          // 名前は同じでもよいので、並びの位置も添えて見分ける
          key={`${String(at)}-${ch.name}`}
          top={at === 0 ? 'リーダー' : `${String(at + 1)}人目`}
          picture={<Portrait art={faceArtOf(ch)} />}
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
