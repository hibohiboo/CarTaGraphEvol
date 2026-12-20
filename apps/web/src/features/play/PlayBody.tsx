import type { ComponentType } from 'react';
import type { Card, CharacterBook } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { EditBar } from './edit/EditBar.tsx';
import type { TextEdits } from './edit/useTextEdits.ts';
import { PlayDock } from './PlayDock.tsx';
import { PlayLicense } from './head/PlayLicense.tsx';
import { PlayStage } from './scene/PlayStage.tsx';
import type { usePlay } from './usePlay.ts';

/** 遊びながら、いまの場面を直す画面（#168）。GM モードのときだけ、app から渡る */
export type SceneEditor = ComponentType<{
  original: Scenario;
  draft: Scenario;
  at: string;
  onChange: (draft: Scenario) => void;
}>;

/**
 * 帯の下に見せるもの。場面を直しているあいだは場面のフォーム（#168）、冒険者証を開いているあいだは冒険者証（#74）、
 * それ以外は物語と手札を見せる。
 */
export function PlayBody({
  p,
  ed,
  book,
  scenario,
  view,
  draft,
  onDraft,
  onSheet,
  listening,
  fill,
  writing,
  onWriting,
  onBack,
  onAdopt,
  debug,
  Editor,
}: {
  p: ReturnType<typeof usePlay>;
  ed: TextEdits;
  book: CharacterBook;
  scenario: Scenario;
  view: 'scene' | 'sheet' | 'play';
  draft: Scenario;
  onDraft: (draft: Scenario) => void;
  onSheet: (open: boolean) => void;
  listening: boolean;
  fill: (t: string) => string;
  writing: boolean;
  onWriting: (writing: boolean) => void;
  onBack: () => void;
  onAdopt: (by: number, card: Card) => void;
  debug: boolean | undefined;
  Editor: SceneEditor | undefined;
}) {
  const { play } = p;
  if (view === 'scene' && Editor) {
    return <Editor original={scenario} draft={draft} at={play.beatId} onChange={onDraft} />;
  }
  if (view === 'sheet') {
    return (
      <PlayLicense
        book={book}
        character={play.character}
        play={play}
        trail={p.trail}
        onEquip={(id, on) => {
          p.equip(id, on);
          // 戦闘の中で付け替えたら、手番が進むので、冒険者証を閉じて知らせを読む
          if (play.battle) onSheet(false);
        }}
      />
    );
  }
  return (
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
          onWriting={onWriting}
          onBack={onBack}
          onAdopt={onAdopt}
          debug={debug}
        />
      )}
    </>
  );
}
