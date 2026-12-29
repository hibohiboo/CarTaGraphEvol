import { useState } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TrailScene } from '@cartagraph/core/game/footprint/trail.ts';
import { usesHp } from '@cartagraph/core/scenario/facts.ts';
import { ReportPanel } from '../report/ReportPanel.tsx';
import { PlayMenu } from './PlayMenu.tsx';
import { Vitals } from './Vitals.tsx';

export function PlayHead({
  play,
  trail,
  hand,
  reading,
  hps,
  editing,
  onReread,
  onEdit,
  editingScene,
  onScene,
  onQuit,
}: {
  play: Play;
  trail: TrailScene[];
  hand: Card[];
  reading: boolean;
  /** 省くと、いまの HP */
  hps?: number[] | undefined;
  editing: boolean;
  /** 過去ログを開けないあいだは省く */
  onReread?: (() => void) | undefined;
  onEdit: () => void;
  editingScene?: boolean;
  /** GM モードのときだけ渡す */
  onScene?: (() => void) | undefined;
  onQuit: () => void;
}) {
  const { title } = play.scenario;
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);
  return (
    <div className="play-head">
      <p className="prog">
        {title}
        {usesHp(play.scenario) ? <Vitals play={play} hps={hps} /> : null}
      </p>
      <button
        type="button"
        className="secondary"
        aria-expanded={menu}
        onClick={() => {
          setMenu(!menu);
        }}
      >
        メニュー
      </button>
      <PlayMenu
        open={menu}
        items={[
          { label: '読み返す', onSelect: onReread },
          { label: editing ? '直すのをやめる' : '文を直す', onSelect: onEdit },
          ...(onScene
            ? [
                {
                  label: editingScene ? 'シーンを直すのをやめる' : 'シーンを直す',
                  onSelect: onScene,
                },
              ]
            : []),
          {
            label: '気づき',
            onSelect: () => {
              setReport(true);
            },
          },
          { label: 'やめる', onSelect: onQuit },
        ]}
        onClose={() => {
          setMenu(false);
        }}
      />
      <ReportPanel
        open={report}
        play={play}
        trail={trail}
        hand={hand}
        reading={reading}
        onClose={() => {
          setReport(false);
        }}
      />
    </div>
  );
}
