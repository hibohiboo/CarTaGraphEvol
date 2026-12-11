import { useState } from 'react';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { fillText } from '@cartagraph/core/game/play.ts';
import type { Message } from '@cartagraph/core/game/messages.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { BattleScene } from './battle/BattleScene.tsx';
import { EditBar } from './edit/EditBar.tsx';
import { EditScene } from './scene/EditScene.tsx';
import { ListenScene } from './scene/ListenScene.tsx';
import './play.css';
import { PlayDock } from './PlayDock.tsx';
import { PlayHead } from './head/PlayHead.tsx';
import { PlayLicense } from './head/PlayLicense.tsx';
import { StoryScene } from './scene/StoryScene.tsx';
import { usePlay } from './usePlay.ts';
import { useTextEdits } from './edit/useTextEdits.ts';

interface Props {
  book: CharacterBook;
  character: Character;
  scenario: Scenario;
  onBack: () => void;
}

/**
 * シナリオを、手札を1枚ずつ出して進める。手札は画面の下に持ち、上で物語を読む（#11）。
 * 進み方は usePlay、文の直しは useTextEdits が持ち、ここは場面ごとの部品を並べるだけ。
 */
export function Play({ book, character, scenario, onBack }: Props) {
  const p = usePlay(book, character, scenario);
  const ed = useTextEdits();
  const { play } = p;
  // 白紙の札を書いているか。冒険者証を開け閉めしても、書く欄に戻れるように、ここに持つ
  const [writing, setWriting] = useState(false);
  // 冒険者証は、遊んでいる途中でも上の帯から開ける（#74）
  const [sheet, setSheet] = useState(false);

  const fill = (t: string) => fillText(t, book, character);
  const listening = p.reading && !ed.editing && p.messages.length > 0;
  const show = (m: Message) => fill(ed.edited(m.path) ?? m.text);
  const back = () => {
    const lost = ed.list.length > 0 ? '直した文は PR にしていないので消えます。' : '';
    if (window.confirm(`ここでやめて、シナリオ選びに戻りますか？${lost}`)) onBack();
  };

  return (
    <section className="play">
      <PlayHead
        play={play}
        trail={p.trail}
        hand={p.hand}
        name={character.name}
        sheet={sheet}
        reading={listening}
        onSheet={() => {
          setSheet(!sheet);
        }}
        onQuit={back}
      />
      {/* 冒険者証を開いているあいだは、物語と手札の代わりに冒険者証を見せる（#74） */}
      {sheet ? (
        <PlayLicense
          book={book}
          character={character}
          play={play}
          trail={p.trail}
          onEquip={(id, on) => {
            p.equip(id, on);
            // 戦闘の中で付け替えたら、手番が進むので、冒険者証を閉じて知らせを読む
            if (play.battle) setSheet(false);
          }}
        />
      ) : (
        <>
          <EditBar
            scenario={scenario}
            editing={ed.editing}
            edits={ed.list}
            onToggle={ed.toggle}
            onSent={ed.sent}
          />
          {ed.editing ? <EditScene play={play} fill={fill} ed={ed} /> : null}
          {listening ? (
            <ListenScene
              play={play}
              messages={p.messages}
              readKey={p.readKey}
              show={show}
              onDone={p.doneReading}
            />
          ) : null}
          {ed.editing || listening ? null : (
            // 戦闘の最中は、場面の文の代わりに盤を出す（#104・#115）
            <>
              {play.battle ? (
                <BattleScene
                  play={play}
                  target={p.target}
                  onTarget={p.setTarget}
                  onReread={p.read}
                />
              ) : (
                <StoryScene play={play} fill={fill} ed={ed} onReread={p.read} />
              )}
            </>
          )}
          {listening ? null : (
            <PlayDock p={p} writing={writing} onWriting={setWriting} onBack={onBack} />
          )}
        </>
      )}
    </section>
  );
}
