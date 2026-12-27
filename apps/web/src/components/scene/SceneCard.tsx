import { SCENE_TYPES, sceneTypeOf } from '@cartagraph/core/board/phase.ts';
import type { Beat } from '@cartagraph/core/scenario/types.ts';
import type { WorldCard } from '@cartagraph/core/world/world.ts';
import { artOf } from '../world/arts.ts';
import { sceneArtOf } from './arts.ts';
import './scene.css';

const MAX_CAST_ICONS = 5;

export function SceneCard({
  id,
  beat,
  cast,
  changed,
  onPick,
}: {
  /** 「シナリオの id/シーンの id」。シーンごとの絵を引く */
  id: string;
  beat: Beat;
  cast: WorldCard[];
  changed: boolean;
  onPick: () => void;
}) {
  const type = sceneTypeOf(beat);
  const art = sceneArtOf(id, type);
  const shown = cast.length > MAX_CAST_ICONS ? cast.slice(0, MAX_CAST_ICONS - 1) : cast;
  return (
    <button type="button" className={`scene-card${type ? ` scene-${type}` : ''}`} onClick={onPick}>
      <span className="scene-top">
        <span>{type ? SCENE_TYPES[type] : null}</span>
        {changed ? <span className="scene-changed">直した</span> : null}
      </span>
      <span className="scene-title">{beat.title}</span>
      {art ? (
        <span className="scene-art">
          <img src={art.icon} alt="" aria-hidden />
        </span>
      ) : null}
      {beat.aim ? <span className="scene-aim">{beat.aim}</span> : null}
      <span className="scene-cast">
        {shown.map((c) => (
          <img key={c.id} src={artOf(c).icon} alt={c.name} title={c.name} />
        ))}
        {cast.length > shown.length ? <span>+{cast.length - shown.length}</span> : null}
      </span>
    </button>
  );
}
