import { leaderOf } from '@cartagraph/core/game/party/members.ts';
import type { LogScene } from '@cartagraph/core/game/footprint/log.ts';
import { useEffect, useState, type ReactNode } from 'react';
import type { Card, Character, CharacterBook, Joined } from '@cartagraph/core/card/types.ts';
import { fillText } from '@cartagraph/core/card/character.ts';
import { fillWords, wordsOf } from '@cartagraph/core/scenario/natures.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import './play.css';
import { PlayBody, type SceneEditor } from './PlayBody.tsx';
import { PlayHead } from './head/PlayHead.tsx';
import { usePartySheet } from './head/usePartySheet.ts';
import type { Ending } from '@cartagraph/core/roster/memories.ts';
import { exitOf } from './end/exit.ts';
import { usePlay } from './usePlay.ts';
import { usePlayView } from './view/usePlayView.ts';
import { useTextEdits } from './edit/useTextEdits.ts';

/** 前の回のものは出さないように、回の番号と組にする */
export interface GrowthView {
  run: string;
  view: ReactNode;
}

const viewIn = (g: GrowthView | undefined, run: string | undefined): ReactNode =>
  g?.run === run ? g?.view : undefined;

export interface Newcomers {
  run: string;
  names: string[];
}

/** 前の回のものは出さない */
const namesIn = (n: Newcomers | undefined, run: string | undefined) =>
  n?.run === run ? n?.names : undefined;

interface Props {
  book: CharacterBook;
  /** 先頭がリーダー */
  party: Character[];
  scenario: Scenario;
  /** 前の話で付いた性格のタグも数える（#267） */
  scenarios: Scenario[];
  /** 遊び始める前に、続けて読んだ文。過去ログの頭に載せる */
  told?: LogScene[] | undefined;
  onBack: () => void;
  onJoin: (joined: Joined[], run: string) => void;
  newcomers?: Newcomers | undefined;
  /** shown は、見せたカードのすべて */
  onAdopt: (by: number, cards: Card[], shown: Card[]) => void;
  /** カードを選んだあとにも呼ぶ。描画のたびに作り直さない関数を渡す */
  onEnd: (ending: Ending) => void;
  onFinish: (ending: Ending) => void;
  note?: string | undefined;
  debug?: boolean;
  /** 名簿の外で、その話だけを試している（#368） */
  trial?: boolean;
  /** 結末カードを残さない */
  unfiled: boolean;
  growth?: GrowthView | undefined;
  /** 直したシナリオ（draft）はここが持ち、直すたびに、遊んでいるシナリオにも当てる */
  SceneEditor?: SceneEditor | undefined;
}

export function Play({
  book,
  party,
  scenario,
  scenarios,
  told,
  onBack,
  onJoin,
  newcomers,
  onAdopt,
  onEnd,
  onFinish,
  note,
  debug,
  trial = false,
  unfiled,
  growth,
  SceneEditor,
}: Props) {
  const p = usePlay(book, party, scenario, scenarios);
  const character = leaderOf(p.play.party).character;
  const ed = useTextEdits();
  const { play, joined, ending } = p;
  // 同じ仲間は、名簿の側で重ねない
  useEffect(() => {
    if (ending && joined.length > 0) onJoin(joined, ending.run);
  }, [ending, joined, onJoin]);
  useEffect(() => {
    if (ending) onEnd(ending);
  }, [ending, onEnd]);
  useEffect(() => {
    if (ending) onFinish(ending);
  }, [ending, onFinish]);
  // シーンを直す画面と行き来しても、書く欄に戻れるように、ここに持つ
  const [writing, setWriting] = useState(false);
  const sheet = usePartySheet();
  const [editingScene, setEditingScene] = useState(false);
  const [draft, setDraft] = useState(scenario);

  const words = wordsOf(play);
  const fill = (t: string) => fillWords(fillText(t, book, character), words);
  const listening = p.reading && !ed.editing && p.messages.length > 0;
  const view = usePlayView({
    busy: listening || writing,
    editing: ed.editing,
    ended: Boolean(p.beat.end),
  });
  const back = () => {
    const lost =
      ed.list.length > 0 || draft !== scenario ? '直したものは PR にしていないので消えます。' : '';
    if (window.confirm(`ここでやめて、${exitOf(trial)}に戻りますか？${lost}`)) onBack();
  };

  return (
    <section className="play full-page">
      <PlayHead
        play={play}
        trail={p.trail}
        hand={p.hand}
        reading={listening}
        editing={ed.editing}
        onReread={
          view.busy || ed.editing
            ? undefined
            : () => {
                sheet.close();
                setEditingScene(false);
                view.setView('log');
              }
        }
        onEdit={() => {
          sheet.close();
          setEditingScene(false);
          ed.toggle();
        }}
        editingScene={editingScene}
        onScene={
          SceneEditor &&
          (() => {
            sheet.close();
            setEditingScene(!editingScene);
          })
        }
        onQuit={back}
      />
      <PlayBody
        p={p}
        view={view}
        ed={ed}
        book={book}
        scenario={scenario}
        scenarios={scenarios}
        told={told}
        editingScene={editingScene}
        draft={draft}
        onDraft={(next) => {
          setDraft(next);
          p.applyScenario(next);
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
        trial={trial}
        unfiled={unfiled}
        growth={viewIn(growth, ending?.run)}
        Editor={SceneEditor}
      />
    </section>
  );
}
