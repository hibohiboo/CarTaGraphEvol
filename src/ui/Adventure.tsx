import { useState } from 'react';
import { handOf, traitOf } from '../card/character.ts';
import { clearCharacter, loadCharacter, saveCharacter } from '../card/store.ts';
import type { Character } from '../card/types.ts';
import { book, coming, scenarios } from '../data.ts';
import type { Scenario } from '../scenario/types.ts';
import { CardView, ChoiceCard } from './Card.tsx';
import { Create } from './Create.tsx';
import { Play } from './Play.tsx';

/** 「遊ぶ」：キャラクターがいなければ作る。いれば冒険者証からシナリオを選ぶ */
export function Adventure() {
  const [character, setCharacter] = useState(() => loadCharacter(book));
  const [playing, setPlaying] = useState<Scenario>();

  if (!character) {
    return (
      <Create
        book={book}
        onDone={(made) => {
          saveCharacter(made);
          setCharacter(made);
        }}
      />
    );
  }
  if (playing) {
    return (
      <Play
        book={book}
        character={character}
        scenario={playing}
        onBack={() => {
          setPlaying(undefined);
        }}
      />
    );
  }
  return (
    <Home
      character={character}
      onPlay={(s) => {
        setPlaying(s);
        window.scrollTo(0, 0);
      }}
      onRemake={() => {
        if (window.confirm(`${character.name}の冒険者証を破いて、作り直しますか？`)) {
          clearCharacter();
          setCharacter(undefined);
        }
      }}
    />
  );
}

/** 冒険者証（キャラカード）と、シナリオを選ぶところ */
function Home({
  character: ch,
  onPlay,
  onRemake,
}: {
  character: Character;
  onPlay: (s: Scenario) => void;
  onRemake: () => void;
}) {
  return (
    <section className="home">
      <div className="license">
        <p className="license-top">冒険者証</p>
        <p className="license-name">{ch.name}</p>
        <p className="license-meta">
          生まれ：{traitOf(book.origins, ch.origin).name}　得意：
          {traitOf(book.fortes, ch.forte).name}
        </p>
        <p className="lbl">手札</p>
        <div className="hand">
          {handOf(book, ch).map((c) => (
            <CardView key={c.id} card={c} />
          ))}
        </div>
      </div>
      <h2>シナリオを選ぶ</h2>
      <div className="hand">
        {scenarios.map((s) => (
          <ChoiceCard
            key={s.id}
            top="シナリオ"
            name={s.title}
            text={s.summary}
            onChoose={() => {
              onPlay(s);
            }}
          />
        ))}
        {coming.map((s) => (
          <ChoiceCard key={s.title} top="準備中" name={s.title} text={s.summary} />
        ))}
      </div>
      <button type="button" className="secondary" onClick={onRemake}>
        冒険者を作り直す
      </button>
    </section>
  );
}
