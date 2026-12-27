import { useState } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { ReportPanel } from '../report/ReportPanel.tsx';
import { PlayMenu } from './PlayMenu.tsx';
import { Vitals } from './Vitals.tsx';

/**
 * 遊ぶ画面の上の帯：シナリオ名と HP・MP（#100）・メニュー（#141）。
 * メニューには、読み返す・文を直す・シーンを直す（GM モード、#168）・気づき（#58）・やめるをまとめる。気づきの欄は、帯の下に開く
 */
export function PlayHead({
  play,
  trail,
  hand,
  reading,
  hps,
  editing,
  onReread,
  onEdit,
  scene,
  onScene,
  onQuit,
}: {
  play: Play;
  trail: TrailScene[];
  hand: Card[];
  reading: boolean;
  /** 上の帯に出す、パーティーの並びの HP（#115・#147）。省くと、いまの HP */
  hps?: number[] | undefined;
  editing: boolean;
  /** 読み返せるものが無いときは省く */
  onReread?: (() => void) | undefined;
  onEdit: () => void;
  /** シーンを直しているか（#168） */
  scene?: boolean;
  /** GM モードのときだけ渡す。メニューに「シーンを直す」を出す（#168） */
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
        <Vitals play={play} hps={hps} />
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
            ? [{ label: scene ? 'シーンを直すのをやめる' : 'シーンを直す', onSelect: onScene }]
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
