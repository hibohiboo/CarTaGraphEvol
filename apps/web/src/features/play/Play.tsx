import { useState } from 'react';
import { HandScroll } from '../../components/HandScroll.tsx';
import { License } from '../../components/License.tsx';
import { LicenseTab } from '../../components/LicenseTab.tsx';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { metOf } from '@cartagraph/core/game/companions.ts';
import { fillText } from '@cartagraph/core/game/play.ts';
import { entered, type Message } from '@cartagraph/core/game/messages.ts';
import type { TextPath } from '@cartagraph/core/scenario/edit.ts';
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
import { usePlay } from './usePlay.ts';
import { useTextEdits } from './useTextEdits.ts';

interface Props {
  book: CharacterBook;
  character: Character;
  scenario: Scenario;
  onBack: () => void;
}

/**
 * シナリオを、手札を1枚ずつ出して進める。手札は画面の下に持ち、上で物語を読む（#11）。
 * 進み方は usePlay、文の直しは useTextEdits が持ち、ここは並べるだけ。
 */
export function Play({ book, character, scenario, onBack }: Props) {
  const p = usePlay(book, character, scenario);
  const ed = useTextEdits();
  const { play, beat } = p;
  // 白紙の札を書いているか。冒険者証は、遊んでいる途中でも上の帯から開ける（#74）
  const [writing, setWriting] = useState(false);
  const [sheet, setSheet] = useState(false);

  const fill = (t: string) => fillText(t, book, character);
  const listening = p.reading && !ed.editing && p.messages.length > 0;
  const show = (m: Message) => fill(ed.edited(m.path) ?? m.text);
  /** 文の並び：直しているときは書き換える欄、ふだんは直しを当てた文 */
  const text = (base: TextPath | undefined, lines: string[]) =>
    ed.editing && base ? (
      <EditProse base={base} lines={lines} edits={ed.edits} onEdit={ed.edit} />
    ) : (
      <Prose lines={lines.map((t, i) => ed.edited(base && [...base, i]) ?? t)} fill={fill} />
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
            const lost = ed.list.length > 0 ? '直した文は PR にしていないので消えます。' : '';
            if (window.confirm(`ここでやめて、シナリオ選びに戻りますか？${lost}`)) onBack();
          }}
        >
          やめる
        </button>
        <ReportButton play={play} hand={p.hand} reading={listening} />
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
            editing={ed.editing}
            edits={ed.list}
            onToggle={ed.toggle}
            onSent={ed.sent}
          />
          {ed.editing ? (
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
                key={p.readKey}
                messages={p.messages}
                show={show}
                onDone={p.doneReading}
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
                <button type="button" className="secondary reread" onClick={p.read}>
                  読み返す
                </button>
              ) : null}
            </>
          )}
          {listening ? null : beat.end ? (
            <End play={play} onAgain={p.again} onBack={onBack} />
          ) : (
            <div className="hand-dock">
              {writing ? (
                <>
                  <BlankCard play={play} hand={p.hand} open />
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
                    <button type="button" className="secondary back-to-hand" onClick={p.unfocus}>
                      ほかの札に戻る
                    </button>
                  ) : null}
                  <HandScroll
                    items={p.items}
                    onPlay={(it) => {
                      if (it.type === 'blank') setWriting(true);
                      else p.put(it.card);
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
