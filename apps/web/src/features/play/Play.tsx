import { useEffect, useState } from 'react';
import type { Card, Character, CharacterBook, Joined } from '@cartagraph/core/card/types.ts';
import { pcsOf } from '@cartagraph/core/game/battle.ts';
import { fillText } from '@cartagraph/core/game/play.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import './play.css';
import { PlayBody, type SceneEditor } from './PlayBody.tsx';
import { PlayHead } from './head/PlayHead.tsx';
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
  /**
   * GM モード（#168）なら、いまの場面を部品のフォームで直す画面。直したシナリオ（draft）はここが持ち、
   * 直すたびに、遊んでいるシナリオにも当てる（すぐ遊んで確かめられる）
   */
  SceneEditor?: SceneEditor | undefined;
}

function viewOf(scene: boolean, sheet: boolean): 'scene' | 'sheet' | 'play' {
  if (scene) return 'scene';
  return sheet ? 'sheet' : 'play';
}

/**
 * シナリオを、手札を1枚ずつ出して進める。手札は画面の下に持ち、上で物語を読む（#11）。
 * 進み方は usePlay、文の直しは useTextEdits が持ち、ここは場面ごとの部品を並べるだけ。
 */
export function Play({
  book,
  party,
  scenario,
  onBack,
  onJoin,
  onAdopt,
  debug,
  SceneEditor,
}: Props) {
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
  // 場面を直しているか（#168）と、直したシナリオ
  const [scene, setScene] = useState(false);
  const [draft, setDraft] = useState(scenario);

  const fill = (t: string) => fillText(t, book, character);
  const listening = p.reading && !ed.editing && p.messages.length > 0;
  // 読み返せるのは、知らせを読んでいないときで、戦闘の盤か、直前の知らせか、場面の文があるとき
  const rereadable =
    !listening && (Boolean(play.battle) || Boolean(play.last) || play.lines.length > 0);
  const back = () => {
    const lost =
      ed.list.length > 0 || draft !== scenario ? '直したものは PR にしていないので消えます。' : '';
    if (window.confirm(`ここでやめて、シナリオ選びに戻りますか？${lost}`)) onBack();
  };

  return (
    <section className="play full-page">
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
          setScene(false);
          ed.toggle();
        }}
        scene={scene}
        onScene={
          SceneEditor &&
          (() => {
            setSheet(false);
            setScene(!scene);
          })
        }
        onQuit={back}
      />
      <PlayBody
        p={p}
        ed={ed}
        book={book}
        scenario={scenario}
        view={viewOf(scene, sheet)}
        draft={draft}
        onDraft={(next) => {
          setDraft(next);
          p.retell(next);
        }}
        onSheet={setSheet}
        listening={listening}
        fill={fill}
        writing={writing}
        onWriting={setWriting}
        onBack={onBack}
        onAdopt={onAdopt}
        debug={debug}
        Editor={SceneEditor}
      />
    </section>
  );
}
