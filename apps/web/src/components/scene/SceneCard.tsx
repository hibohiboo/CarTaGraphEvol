import { SCENE_TYPES, sceneTypeOf } from '@cartagraph/core/board/phase.ts';
import type { Beat } from '@cartagraph/core/scenario/types.ts';
import type { WorldCard } from '@cartagraph/core/world/world.ts';
import { artOf } from '../world/arts.ts';
import { sceneArtOf } from './arts.ts';
import './scene.css';

/** カードの下に並べる、世界観カードのアイコンの数。これより多ければ、残りは数で出す */
const SHOWN = 5;

/** シーンのカード（#237）：種別・題・絵・目的・出てくる世界観カード。押すと、そのシーンを直す */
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
  /** このシーンに出る世界観カード */
  cast: WorldCard[];
  /** 直してあるか */
  changed: boolean;
  onPick: () => void;
}) {
  const type = sceneTypeOf(beat);
  const art = sceneArtOf(id, type);
  const shown = cast.length > SHOWN ? cast.slice(0, SHOWN - 1) : cast;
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
