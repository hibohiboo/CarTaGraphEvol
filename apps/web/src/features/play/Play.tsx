import { useEffect, useState } from 'react';
import type { Card, Character, CharacterBook, Joined } from '@cartagraph/core/card/types.ts';
import { pcsOf } from '@cartagraph/core/game/battle.ts';
import { fillText } from '@cartagraph/core/game/play.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import './play.css';
import { PlayBody, type SceneEditor } from './PlayBody.tsx';
import { PlayHead } from './head/PlayHead.tsx';
import { usePartySheet } from './head/usePartySheet.ts';
import type { Ending } from '../../lib/memories.ts';
import { usePlay } from './usePlay.ts';
import { useTextEdits } from './edit/useTextEdits.ts';

/** 新しく名簿に入った仲間（#147）と、その遊びの回の番号 */
export interface Newcomers {
  run: string;
  names: string[];
}

/** この回で新しく入った仲間の名前。前の回のものは出さない */
const namesIn = (n: Newcomers | undefined, run: string | undefined) =>
  n?.run === run ? n?.names : undefined;

interface Props {
  book: CharacterBook;
  /** 遊ぶパーティー（#147）。先頭がリーダー */
  party: Character[];
  scenario: Scenario;
  onBack: () => void;
  /** 結末で、仲間を酒場に登録する（#147） */
  onJoin: (joined: Joined[], run: string) => void;
  /** onJoin で、新しく名簿に入った仲間の名前。run は、その遊びの回 */
  newcomers?: Newcomers | undefined;
  /** 結末で、見つけた特徴を、パーティーの by 番目の冒険者のデッキに加える（#161）。shown は、見せたカードのすべて */
  onAdopt: (by: number, cards: Card[], shown: Card[]) => void;
  /** 結末に着いたら（カードを選んだあとも）、冒険の記憶に残す（#205）。描画のたびに作り直さない関数を渡す */
  onEnd: (ending: Ending) => void;
  /** 結末に着いたら、結末カードを酒場に残し（#211）、亡くなった人がいれば「旅の終わり」に移す（#209） */
  onFinish: (ending: Ending) => void;
  /** 記憶に残せなかったときなどの、結末に出す知らせ */
  note?: string | undefined;
  /** デバッグモード（#165）。旅路ボードに、どのカードで特徴が見つかったかを出す */
  debug?: boolean;
  /**
   * GM モード（#168）なら、いまのシーンを部品のフォームで直す画面。直したシナリオ（draft）はここが持ち、
   * 直すたびに、遊んでいるシナリオにも当てる（すぐ遊んで確かめられる）
   */
  SceneEditor?: SceneEditor | undefined;
}

/**
 * シナリオを、手札を1枚ずつ出して進める。手札は画面の下に持ち、上で物語を読む（#11）。
 * 進み方は usePlay、文の直しは useTextEdits が持ち、ここはシーンごとの部品を並べるだけ。
 */
export function Play({
  book,
  party,
  scenario,
  onBack,
  onJoin,
  newcomers,
  onAdopt,
  onEnd,
  onFinish,
  note,
  debug,
  SceneEditor,
}: Props) {
  const p = usePlay(book, party, scenario);
  const character = p.play.character;
  const ed = useTextEdits();
  const { play, joined, ending } = p;
  // 結末に着いたら、いっしょにいた仲間を酒場に登録する（#147）。同じ仲間は名簿の側で重ねない
  useEffect(() => {
    if (ending && joined.length > 0) onJoin(joined, ending.run);
  }, [ending, joined, onJoin]);
  useEffect(() => {
    if (ending) onEnd(ending);
  }, [ending, onEnd]);
  useEffect(() => {
    if (ending) onFinish(ending);
  }, [ending, onFinish]);
  // 白紙のカードを書いているか。シーンを直す画面と行き来しても、書く欄に戻れるように、ここに持つ
  const [writing, setWriting] = useState(false);
  // 冒険者証は、遊んでいる途中でも手札の「パーティー」のカードから開ける（#74・#197）
  const sheet = usePartySheet();
  // シーンを直しているか（#168）と、直したシナリオ
  const [scene, setScene] = useState(false);
  const [draft, setDraft] = useState(scenario);

  const fill = (t: string) => fillText(t, book, character);
  const listening = p.reading && !ed.editing && p.messages.length > 0;
  // 読み返せるのは、知らせを読んでいないときで、戦闘ボードか、直前の知らせか、シーンの描写があるとき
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
        reading={listening}
        hps={p.board && pcsOf(p.board).map((f) => f.hp)}
        editing={ed.editing}
        onReread={rereadable ? p.read : undefined}
        onEdit={() => {
          // 冒険者証を開いていたら閉じて、直す文を見せる
          sheet.close();
          setScene(false);
          ed.toggle();
        }}
        scene={scene}
        onScene={
          SceneEditor &&
          (() => {
            sheet.close();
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
        scene={scene}
        draft={draft}
        onDraft={(next) => {
          setDraft(next);
          p.retell(next);
        }}
        sheet={sheet}
        listening={listening}
        fill={fill}
        writing={writing}
        onWriting={setWriting}
        onBack={onBack}
        onAdopt={(by, cards) => {
          onAdopt(by, cards, p.offers.find((o) => o.by === by)?.cards ?? []);
        }}
        newcomers={namesIn(newcomers, ending?.run)}
        note={note}
        debug={debug}
        Editor={SceneEditor}
      />
    </section>
  );
}
