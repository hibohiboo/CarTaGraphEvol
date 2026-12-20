import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { TrailSceneView } from './TrailSceneView.tsx';
import './trail.css';

/**
 * 足跡（#106）：場面ごとの札を縦に並べる。開くと、その場面で出した札と結果が見える。
 * 戦闘の場面は、もう一段ラウンドに分かれる。debug はデバッグモード（#165）
 */
export function Trail({ trail, debug }: { trail: TrailScene[]; debug?: boolean }) {
  return (
    <ol className="trail">
      {trail.map((s, i) => (
        <li key={`${String(i)}:${s.beatId}`}>
          <TrailSceneView scene={s} debug={debug} />
        </li>
      ))}
    </ol>
  );
}
