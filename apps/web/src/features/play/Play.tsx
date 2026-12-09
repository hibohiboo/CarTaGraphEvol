import { useState } from 'react';
import { handItems } from '../../components/hand.tsx';
import { HandScroll } from '../../components/HandScroll.tsx';
import { License } from '../../components/License.tsx';
import { LicenseTab } from '../../components/LicenseTab.tsx';
import { abilitiesOf, handOf } from '@cartagraph/core/card/character.ts';
import type { Card, Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { metOf } from '@cartagraph/core/game/companions.ts';
import { currentBeat, fillText, playCard, startPlay, unfocus } from '@cartagraph/core/game/play.ts';
import { entered, messagesOf, type Message } from '@cartagraph/core/game/messages.ts';
import { pathKey, type TextEdit, type TextPath } from '@cartagraph/core/scenario/edit.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { BlankCard } from './BlankCard.tsx';
import { EditBar } from './EditBar.tsx';
import { EditProse } from './EditProse.tsx';
import { End } from './End.tsx';
import { MessageWindow } from './MessageWindow.tsx';
import { Outcome } from './Outcome.tsx';
import './play.css';
import { Prose } from './Prose.tsx';
import { ReportButton } from './ReportButton.tsx';

interface Props {
  book: CharacterBook;
  character: Character;
  scenario: Scenario;
  onBack: () => void;
}

/** シナリオを、手札を1枚ずつ出して進める。手札は画面の下に持ち、上で物語を読む（#11） */
export function Play({ book, character, scenario, onBack }: Props) {
  const [play, setPlay] = useState(() =>
    startPlay(scenario, character, abilitiesOf(book, character)),
  );
  const hand = handOf(book, character);
  const beat = currentBeat(play);
  const fill = (t: string) => fillText(t, book, character);
  const [writing, setWriting] = useState(false);
  // 冒険者証は、遊んでいる途中でも上の帯から開ける（#74）
  const [sheet, setSheet] = useState(false);
  // 応えと場面の説明は、メッセージの窓で読む（#50）。読み終えると、いまの状況と手札に戻る
  const [reading, setReading] = useState(true);
  const [readKey, setReadKey] = useState(0);
  const read = () => {
    setReading(true);
    setReadKey((k) => k + 1);
    window.scrollTo(0, 0);
  };
  const put = (card: Card) => {
    setPlay((p) => playCard(p, card));
    read();
  };
  const items = handItems(beat, hand, play.tried, play.held, play.focus);

  // 文を直す（#29）。直しは、PR にするまでこの画面に持つ
  const [editing, setEditing] = useState(false);
  const [edits, setEdits] = useState<Record<string, TextEdit>>({});
  const edit = (path: TextPath, before: string, after: string | undefined) => {
    setEdits((all) => {
      const { [pathKey(path)]: _, ...rest } = all;
      return after === undefined ? rest : { ...rest, [pathKey(path)]: { path, before, after } };
    });
  };
  const messages = messagesOf(play);
  const listening = reading && !editing && messages.length > 0;
  const show = (m: Message) => fill((m.path ? edits[pathKey(m.path)]?.after : undefined) ?? m.text);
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

  return (
    <section className="play">
      <div className="play-head">
        <p className="prog">
          {scenario.title}
          {scenario.limit ? (
            <span
              className="wounds"
              aria-label={`傷 ${String(play.hurt)}／${String(scenario.limit.hurt)}`}
            >
              {'●'.repeat(Math.min(play.hurt, scenario.limit.hurt))}
              {'○'.repeat(Math.max(scenario.limit.hurt - play.hurt, 0))}
            </span>
          ) : null}
        </p>
        <LicenseTab
          name={character.name}
          open={sheet}
          onToggle={() => {
            setSheet(!sheet);
          }}
        />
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
        <ReportButton play={play} hand={hand} reading={listening} />
      </div>
      {/* 冒険者証を開いているあいだは、物語と手札の代わりに冒険者証を見せる（#74） */}
      {sheet ? (
        <div className="license-panel">
          <License
            book={book}
            character={character}
            during={{
              met: metOf(scenario, play.held),
              items: play.held.filter((d) => d.group === '持ち物').map((d) => d.card),
            }}
            {...(scenario.limit ? { wounds: { hurt: play.hurt, limit: scenario.limit.hurt } } : {})}
          />
        </div>
      ) : (
        <>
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
          {editing ? (
            // 直すときは、応え・場面の説明・いまの状況を全部並べて、どれでも直せるようにする
            <>
              {play.last ? (
                <Outcome last={play.last}>
                  {text(
                    play.last.at ? [...play.last.at, 'text'] : undefined,
                    play.last.outcome.text,
                  )}
                </Outcome>
              ) : null}
              <h1>{beat.title}</h1>
              <div className="text">{text(['beats', play.beatId, 'text'], beat.text)}</div>
              {beat.situation ? (
                <>
                  <p className="situation-label">いまの状況</p>
                  <div className="situation">
                    {text(['beats', play.beatId, 'situation'], beat.situation)}
                  </div>
                </>
              ) : null}
            </>
          ) : listening ? (
            <>
              {play.last ? <Outcome last={play.last} /> : null}
              <MessageWindow
                key={readKey}
                messages={messages}
                show={show}
                onDone={() => {
                  setReading(false);
                }}
              />
            </>
          ) : (
            <>
              <h1>{beat.title}</h1>
              {/* 入ったばかりの場面は説明を、とどまったあとは、いまの状況を出す（#50） */}
              {entered(play) || !beat.situation ? (
                <>
                  <div className="text">{text(['beats', play.beatId, 'text'], beat.text)}</div>
                  {beat.deal && beat.deal.length > 0 ? (
                    <p className="dealt">
                      受け取った札：
                      {beat.deal.map((d) => `「${d.card.name}」（${d.group}）`).join('・')}
                    </p>
                  ) : null}
                </>
              ) : (
                <div className="situation">
                  {text(['beats', play.beatId, 'situation'], beat.situation)}
                </div>
              )}
              {play.last ? (
                <button type="button" className="secondary reread" onClick={read}>
                  読み返す
                </button>
              ) : null}
            </>
          )}
          {listening ? null : beat.end ? (
            <End
              play={play}
              onAgain={() => {
                setPlay(startPlay(scenario, character, abilitiesOf(book, character)));
                read();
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
                <>
                  {play.focus ? (
                    <button
                      type="button"
                      className="secondary back-to-hand"
                      onClick={() => {
                        setPlay(unfocus);
                      }}
                    >
                      ほかの札に戻る
                    </button>
                  ) : null}
                  <HandScroll
                    items={items}
                    onPlay={(it) => {
                      if (it.type === 'blank') setWriting(true);
                      else put(it.card);
                    }}
                  />
                </>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
