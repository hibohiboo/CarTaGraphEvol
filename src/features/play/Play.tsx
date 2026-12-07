import { useState } from 'react';
import { handItems } from '../../components/hand.tsx';
import { HandScroll } from '../../components/HandScroll.tsx';
import { handOf } from '../../domain/card/character.ts';
import type { Card, Character, CharacterBook } from '../../domain/card/types.ts';
import { currentBeat, fillText, playCard, responder, startPlay } from '../../domain/game/play.ts';
import { pathKey, type TextEdit, type TextPath } from '../../domain/scenario/edit.ts';
import type { Scenario } from '../../domain/scenario/types.ts';
import { BlankCard } from './BlankCard.tsx';
import { EditBar } from './EditBar.tsx';
import { EditProse } from './EditProse.tsx';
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

  // 文を直す（#29）。直しは、PR にするまでこの画面に持つ
  const [editing, setEditing] = useState(false);
  const [edits, setEdits] = useState<Record<string, TextEdit>>({});
  const edit = (path: TextPath, before: string, after: string | undefined) => {
    setEdits((all) => {
      const { [pathKey(path)]: _, ...rest } = all;
      return after === undefined ? rest : { ...rest, [pathKey(path)]: { path, before, after } };
    });
  };
  /** 文の並び：直しているときは書き換える欄、ふだんは直しを当てた文 */
  const text = (base: TextPath | undefined, lines: string[]) =>
    editing && base ? (
      <EditProse base={base} lines={lines} edits={edits} onEdit={edit} />
    ) : (
      <Prose
        lines={lines.map((t, i) => (base ? edits[pathKey([...base, i])]?.after : undefined) ?? t)}
        fill={fill}
      />
    );
  const lastBeat = play.footprints.at(-1)?.beatId;
  const lastAt =
    play.last && lastBeat !== undefined
      ? responder(play.scenario.beats[lastBeat] ?? beat, play.last.card)?.at
      : undefined;

  return (
    <section className="play">
      <div className="play-head">
        <p className="prog">{scenario.title}</p>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            const lost =
              Object.keys(edits).length > 0 ? '直した文は PR にしていないので消えます。' : '';
            if (window.confirm(`ここでやめて、シナリオ選びに戻りますか？${lost}`)) onBack();
          }}
        >
          やめる
        </button>
      </div>
      <EditBar
        scenario={scenario}
        editing={editing}
        edits={Object.values(edits)}
        onToggle={() => {
          setEditing(!editing);
        }}
        onSent={() => {
          setEdits({});
          setEditing(false);
        }}
      />
      {play.last ? (
        <Outcome card={play.last.card} outcome={play.last.outcome}>
          {text(
            lastAt && lastBeat !== undefined ? ['beats', lastBeat, ...lastAt, 'text'] : undefined,
            play.last.outcome.text,
          )}
        </Outcome>
      ) : null}
      <h1>{beat.title}</h1>
      <div className="text">{text(['beats', play.beatId, 'text'], beat.text)}</div>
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
