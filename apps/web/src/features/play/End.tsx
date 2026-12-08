import type { Play } from '@cartagraph/core/game/play.ts';

/** 結末：足跡を見せ、もう一度かシナリオ選びへ */
export function End({
  play,
  onAgain,
  onBack,
}: {
  play: Play;
  onAgain: () => void;
  onBack: () => void;
}) {
  return (
    <div className="end">
      <h2>足跡</h2>
      <ol className="footprints">
        {play.footprints.map((f, i) => (
          <li key={`${String(i)}:${f.card.id}`}>
            {play.scenario.beats[f.beatId]?.title ?? f.beatId}：「{f.card.name}」（{f.card.kind}）
          </li>
        ))}
      </ol>
      <div className="row">
        <button type="button" onClick={onAgain}>
          もう一度
        </button>
        <button type="button" className="secondary" onClick={onBack}>
          シナリオ選びへ
        </button>
      </div>
    </div>
  );
}
