import { useState } from 'react';
import { birthOf, normalizeName } from '@cartagraph/core/card/character.ts';
import type { Card, Character, CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import type { LogScene } from '@cartagraph/core/game/footprint/log.ts';
import { FacePicker } from '../../components/face/FacePicker.tsx';
import { FACE_ERROR } from '../../components/face/faces.ts';
import { BirthStep } from './BirthStep.tsx';
import { CreateStep } from './CreateStep.tsx';
import { ARRIVE, askHome, DESK, FACE, greetingLog } from './greeting.ts';
import { NAME_ERROR, NameField } from './NameField.tsx';

const GO: Card = {
  id: 'go',
  name: ARRIVE.put,
  text: '樽の向こうで、ネルが待っている。',
  kind: '身のこなし',
};
const NAME: Card = {
  id: 'name',
  name: DESK.put,
  text: '書いた名前を、ネルに言う。',
  kind: '話術',
};
const DRAW: Card = {
  id: 'draw',
  name: FACE.put,
  text: '選んだ顔で、かいてもらう。',
  kind: '話術',
};

export function Greeting({
  book,
  onDone,
  onCancel,
}: {
  book: CharacterBook;
  /** told は、ここで読んだ文 */
  onDone: (ch: Character, told: LogScene[]) => void;
  onCancel: () => void;
}) {
  const [arrived, setArrived] = useState(false);
  const [raw, setRaw] = useState('');
  const [error, setError] = useState('');
  const [name, setName] = useState<string>();
  const [birth, setBirth] = useState<string>();
  const [face, setFace] = useState<Face>();
  if (!arrived) {
    return (
      <CreateStep
        title={ARRIVE.title}
        text={ARRIVE.text}
        cards={[GO]}
        onPut={() => {
          setArrived(true);
        }}
        onCancel={onCancel}
      />
    );
  }
  if (!name) {
    return (
      <CreateStep
        title={DESK.title}
        text={DESK.text}
        cards={[NAME]}
        onPut={() => {
          const ok = normalizeName(raw);
          if (ok) setName(ok);
          else setError(NAME_ERROR);
        }}
        onCancel={onCancel}
      >
        <NameField
          book={book}
          name={raw}
          error={error}
          onName={(n) => {
            setRaw(n);
            setError('');
          }}
        />
      </CreateStep>
    );
  }
  if (!birth) {
    return (
      <BirthStep
        book={book}
        ask={askHome(name)}
        onDone={(b) => {
          setBirth(b);
        }}
        onCancel={onCancel}
      />
    );
  }
  return (
    <CreateStep
      title={DESK.title}
      text={[FACE.text]}
      cards={[DRAW]}
      onPut={() => {
        if (!face) {
          setError(FACE_ERROR);
          return;
        }
        const child = { name, birth, face };
        onDone(child, greetingLog(name, birthOf(book, child)?.name ?? ''));
      }}
      onCancel={onCancel}
    >
      <FacePicker
        face={face}
        onPick={(f) => {
          setFace(f);
          setError('');
        }}
      />
      {error ? <p className="status">{error}</p> : null}
    </CreateStep>
  );
}
