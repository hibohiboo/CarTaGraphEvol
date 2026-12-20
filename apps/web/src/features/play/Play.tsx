import { useEffect, useState } from 'react';
import type { Card, Character, CharacterBook, Joined } from '@cartagraph/core/card/types.ts';
import { pcsOf } from '@cartagraph/core/game/battle.ts';
import { fillText } from '@cartagraph/core/game/play.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { EditBar } from './edit/EditBar.tsx';
import './play.css';
import { PlayDock } from './PlayDock.tsx';
import { PlayHead } from './head/PlayHead.tsx';
import { PlayLicense } from './head/PlayLicense.tsx';
import { PlayStage } from './scene/PlayStage.tsx';
import { usePlay } from './usePlay.ts';
import { useTextEdits } from './edit/useTextEdits.ts';

interface Props {
  book: CharacterBook;
  /** 遊ぶパーティー（#147）。先頭がリーダー */
  party: Character[];
  scenario: Scenario;
  onBack: () => void;
  /** 結末で、仲間を酒場に登録する（#147） */
  onJoin: (joined: Joined[]) => void;
  /** 結末で、見つけた特徴を、パーティーの by 番目の冒険者に付ける（#161） */
  onAdopt: (by: number, card: Card) => void;
  /** デバッグモード（#165）。結末の足跡に、どの札で特徴が見つかったかを出す */
  debug?: boolean;
}

/**
 * シナリオを、手札を1枚ずつ出して進める。手札は画面の下に持ち、上で物語を読む（#11）。
 * 進み方は usePlay、文の直しは useTextEdits が持ち、ここは場面ごとの部品を並べるだけ。
 */
export function Play({ book, party, scenario, onBack, onJoin, onAdopt, debug }: Props) {
  const p = usePlay(book, party, scenario);
  const character = p.play.character;
  const ed = useTextEdits();
  const { play, joined } = p;
  // 結末に着いたら、いっしょにいた仲間を酒場に登録する（#147）。同じ仲間は名簿の側で重ねない
  useEffect(() => {
    if (joined.length > 0) onJoin(joined);
  }, [joined, onJoin]);
  // 白紙の札を書いているか。冒険者証を開け閉めしても、書く欄に戻れるように、ここに持つ
  const [writing, setWriting] = useState(false);
  // 冒険者証は、遊んでいる途中でも上の帯から開ける（#74）
  const [sheet, setSheet] = useState(false);

  const fill = (t: string) => fillText(t, book, character);
  const listening = p.reading && !ed.editing && p.messages.length > 0;
  // 読み返せるのは、知らせを読んでいないときで、戦闘の盤か、直前の知らせか、場面の文があるとき
  const rereadable =
    !listening && (Boolean(play.battle) || Boolean(play.last) || play.lines.length > 0);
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
        hps={p.board && pcsOf(p.board).map((f) => f.hp)}
        editing={ed.editing}
        onSheet={() => {
          setSheet(!sheet);
        }}
        onReread={rereadable ? p.read : undefined}
        onEdit={() => {
          // 冒険者証を開いていたら閉じて、直す文を見せる
          setSheet(false);
          ed.toggle();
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
          <PlayStage p={p} ed={ed} listening={listening} fill={fill} />
          {listening ? null : (
            <PlayDock
              p={p}
              writing={writing}
              onWriting={setWriting}
              onBack={onBack}
              onAdopt={onAdopt}
              debug={debug}
            />
          )}
        </>
      )}
    </section>
  );
}
