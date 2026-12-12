import { LicenseTab } from '../../../components/license/LicenseTab.tsx';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { ReportButton } from '../report/ReportButton.tsx';
import { Vitals } from './Vitals.tsx';

/** 遊ぶ画面の上の帯：シナリオ名と HP・MP（#100）・冒険者証の開け閉め（#74）・やめる・気づき（#58） */
export function PlayHead({
  play,
  trail,
  hand,
  name,
  sheet,
  reading,
  hp,
  onSheet,
  onQuit,
}: {
  play: Play;
  trail: TrailScene[];
  hand: Card[];
  name: string;
  sheet: boolean;
  reading: boolean;
  /** 上の帯に出す HP（#115）。省くと、いまの HP */
  hp?: number | undefined;
  onSheet: () => void;
  onQuit: () => void;
}) {
  const { title } = play.scenario;
  return (
    <div className="play-head">
      <p className="prog">
        {title}
        <Vitals play={play} hp={hp} />
      </p>
      <LicenseTab name={name} open={sheet} onToggle={onSheet} />
      <button type="button" className="secondary" onClick={onQuit}>
        やめる
      </button>
      <ReportButton play={play} trail={trail} hand={hand} reading={reading} />
    </div>
  );
}
