import { LicenseTab } from '../../../components/license/LicenseTab.tsx';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { ReportButton } from '../report/ReportButton.tsx';
import { Wounds } from './Wounds.tsx';

/** 遊ぶ画面の上の帯：シナリオ名と傷・冒険者証の開け閉め（#74）・やめる・気づき（#58） */
export function PlayHead({
  play,
  hand,
  name,
  sheet,
  reading,
  onSheet,
  onQuit,
}: {
  play: Play;
  hand: Card[];
  name: string;
  sheet: boolean;
  reading: boolean;
  onSheet: () => void;
  onQuit: () => void;
}) {
  const { title, limit } = play.scenario;
  return (
    <div className="play-head">
      <p className="prog">
        {title}
        {limit ? <Wounds hurt={play.hurt} limit={limit.hurt} /> : null}
      </p>
      <LicenseTab name={name} open={sheet} onToggle={onSheet} />
      <button type="button" className="secondary" onClick={onQuit}>
        やめる
      </button>
      <ReportButton play={play} hand={hand} reading={reading} />
    </div>
  );
}
