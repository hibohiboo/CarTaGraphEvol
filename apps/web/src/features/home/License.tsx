import { CardView } from '../../components/CardView.tsx';
import { abilitiesOf, handOf, traitOf } from '@cartagraph/core/card/character.ts';
import { KINDS } from '@cartagraph/schema/card.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import './home.css';

/** 冒険者証（キャラカード）：名前・生まれ・得意と、能力値（#72）・手札 */
export function License({ book, character: ch }: { book: CharacterBook; character: Character }) {
  return (
    <div className="license">
      <p className="license-top">冒険者証</p>
      <p className="license-name">{ch.name}</p>
      <p className="license-meta">
        生まれ：{traitOf(book.origins, ch.origin).name}　得意：
        {traitOf(book.fortes, ch.forte).name}
      </p>
      <p className="license-abilities">
        {KINDS.map((k) => `${k} ${String(abilitiesOf(book, ch)[k] ?? 0)}`).join('　')}
      </p>
      <p className="lbl">手札</p>
      <div className="hand">
        {handOf(book, ch).map((c) => (
          <CardView key={c.id} card={c} />
        ))}
      </div>
    </div>
  );
}
