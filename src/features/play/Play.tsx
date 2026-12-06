import { useState } from 'react';
import { CardView } from '../../components/CardView.tsx';
import { handOf } from '../../domain/card/character.ts';
import type { Card, Character, CharacterBook } from '../../domain/card/types.ts';
import { currentBeat, fillText, playCard, startPlay } from '../../domain/game/play.ts';
import type { Scenario } from '../../domain/scenario/types.ts';
import { BlankCard } from './BlankCard.tsx';
import { End } from './End.tsx';
import './play.css';
import { Prose } from './Prose.tsx';

interface Props {
  book: CharacterBook;
  character: Character;
  scenario: Scenario;
  onBack: () => void;
}

/** シナリオを、手札を1枚ずつ出して進める */
export function Play({ book, character, scenario, onBack }: Props) {
  const [play, setPlay] = useState(() => startPlay(scenario, character));
  const hand = handOf(book, character);
  const beat = currentBeat(play);
  const fill = (t: string) => fillText(t, book, character);
  const put = (card: Card) => {
    setPlay((p) => playCard(p, card));
    window.scrollTo(0, 0);
  };

  return (
    <section className="play">
      <p className="prog">{scenario.title}</p>
      {play.last ? (
        <div className="outcome">
          <p className="played">「{play.last.card.name}」を出した</p>
          <Prose lines={play.last.outcome.text} fill={fill} />
          {typeof play.last.outcome.from === 'number' ? (
            <p className="origin">#{play.last.outcome.from} の提案から</p>
          ) : null}
        </div>
      ) : null}
      <h1>{beat.title}</h1>
      <div className="text">
        <Prose lines={beat.text} fill={fill} />
      </div>
      {beat.end ? (
        <End
          play={play}
          onAgain={() => {
            setPlay(startPlay(scenario, character));
          }}
          onBack={onBack}
        />
      ) : (
        <div>
          <p className="lbl">札を1枚出す</p>
          <div className="hand">
            {beat.sceneCards.map((c) => (
              <CardView
                key={c.card.id}
                card={c.card}
                label={`場面の札・${c.card.kind}`}
                onPlay={() => {
                  put(c.card);
                }}
              />
            ))}
            {hand.map((c) => {
              const tried = play.tried.includes(c.id);
              return (
                <CardView
                  key={c.id}
                  card={c}
                  disabled={tried}
                  {...(tried ? { note: 'この場面では、もう出した' } : {})}
                  onPlay={() => {
                    put(c);
                  }}
                />
              );
            })}
          </div>
          <BlankCard play={play} hand={hand} />
        </div>
      )}
    </section>
  );
}
