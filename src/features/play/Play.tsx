import { useState } from 'react';
import { handItems } from '../../components/hand.tsx';
import { HandScroll } from '../../components/HandScroll.tsx';
import { handOf } from '../../domain/card/character.ts';
import type { Card, Character, CharacterBook } from '../../domain/card/types.ts';
import { currentBeat, fillText, playCard, startPlay } from '../../domain/game/play.ts';
import type { Scenario } from '../../domain/scenario/types.ts';
import { BlankCard } from './BlankCard.tsx';
import { End } from './End.tsx';
import { Outcome } from './Outcome.tsx';
import './play.css';
import { Prose } from './Prose.tsx';

interface Props {
  book: CharacterBook;
  character: Character;
  scenario: Scenario;
  onBack: () => void;
}

/** シナリオを、手札を1枚ずつ出して進める。手札は画面の下に持ち、上で物語を読む（#11） */
export function Play({ book, character, scenario, onBack }: Props) {
  const [play, setPlay] = useState(() => startPlay(scenario, character));
  const hand = handOf(book, character);
  const beat = currentBeat(play);
  const fill = (t: string) => fillText(t, book, character);
  const [writing, setWriting] = useState(false);
  const put = (card: Card) => {
    setPlay((p) => playCard(p, card));
    window.scrollTo(0, 0);
  };
  const items = handItems(beat, hand, play.tried);

  return (
    <section className="play">
      <p className="prog">{scenario.title}</p>
      {play.last ? <Outcome card={play.last.card} outcome={play.last.outcome} fill={fill} /> : null}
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
        <div className="hand-dock">
          {writing ? (
            <>
              <BlankCard play={play} hand={hand} open />
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setWriting(false);
                }}
              >
                手札に戻す
              </button>
            </>
          ) : (
            <HandScroll
              items={items}
              onPlay={(it) => {
                if (it.type === 'blank') setWriting(true);
                else put(it.card);
              }}
            />
          )}
        </div>
      )}
    </section>
  );
}
