import { useState } from 'react';
import { ChoiceCard } from '../../components/ChoiceCard.tsx';
import { cardOf } from '../../domain/card/character.ts';
import type { Character, CharacterBook } from '../../domain/card/types.ts';
import { NameStep } from './NameStep.tsx';

type Step =
  | { at: 'origin' }
  | { at: 'forte'; origin: string }
  | { at: 'name'; origin: string; forte: string };

/** キャラクターを作る：生まれ → 得意 → 名前 */
export function Create({ book, onDone }: { book: CharacterBook; onDone: (ch: Character) => void }) {
  const [step, setStep] = useState<Step>({ at: 'origin' });
  const cardsNote = (ids: string[]) =>
    ids.map((id) => `${cardOf(book, id).name}（${cardOf(book, id).kind}）`).join('・');

  switch (step.at) {
    case 'origin':
      return (
        <section>
          <h1>冒険者の登録</h1>
          <p className="lead">
            受付で、登録用紙を渡された。最初の欄は「生まれ」。あなたは、どこで育ったのだろう。
          </p>
          <div className="hand">
            {book.origins.map((t) => (
              <ChoiceCard
                key={t.id}
                top="生まれ"
                name={t.name}
                text={t.text}
                note={cardsNote(t.cards)}
                onChoose={() => {
                  setStep({ at: 'forte', origin: t.id });
                }}
              />
            ))}
          </div>
        </section>
      );
    case 'forte':
      return (
        <section>
          <h1>得意なこと</h1>
          <p className="lead">次の欄は「得意」。いちばん自信のあることを書き入れる。</p>
          <div className="hand">
            {book.fortes.map((t) => (
              <ChoiceCard
                key={t.id}
                top="得意"
                name={t.name}
                text={t.text}
                note={cardsNote(t.cards)}
                onChoose={() => {
                  setStep({ at: 'name', origin: step.origin, forte: t.id });
                }}
              />
            ))}
          </div>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setStep({ at: 'origin' });
            }}
          >
            生まれを選び直す
          </button>
        </section>
      );
    // 'name'
    default:
      return (
        <NameStep
          onBack={() => {
            setStep({ at: 'forte', origin: step.origin });
          }}
          onDone={(name) => {
            onDone({ name, origin: step.origin, forte: step.forte });
          }}
        />
      );
  }
}
