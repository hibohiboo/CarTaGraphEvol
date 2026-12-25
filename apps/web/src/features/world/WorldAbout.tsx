import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import type { World, WorldCard } from '@cartagraph/core/world/world.ts';
import { WorldForm } from './edit/WorldForm.tsx';
import { WorldDetail } from './WorldDetail.tsx';
import { WorldModal } from './WorldModal.tsx';

/** 目立たせているもの。札かタグの、どちらか1つ */
export interface Focus {
  card?: string;
  tag?: string;
  /** 札を直すフォームを出しているか */
  edit?: boolean;
  /** カードプールの窓から、図へ移ってきたところか */
  arrived?: boolean;
}

/** 選んだ札のこと：詳しい欄か、直すフォーム。カードプールでは窓を重ね、図では下に出す（#228） */
export function WorldAbout({
  card,
  world,
  scenarios,
  inPool,
  focus,
  onFocus,
  onChange,
  onGraph,
}: {
  card: WorldCard;
  world: World;
  scenarios: Scenario[];
  inPool: boolean;
  focus: Focus;
  onFocus: (focus: Focus) => void;
  onChange: (world: World) => void;
  /** 図へ移る */
  onGraph: () => void;
}) {
  const about = focus.edit ? (
    <WorldForm
      key={card.id}
      card={card}
      world={world}
      scenarios={scenarios}
      onChange={onChange}
      onRemove={(next) => {
        onChange(next);
        onFocus({});
      }}
      onClose={() => {
        onFocus({ card: card.id });
      }}
    />
  ) : (
    <WorldDetail
      key={card.id}
      card={card}
      world={world}
      scenarios={scenarios}
      onPick={(id) => {
        onFocus({ card: id });
      }}
      onEdit={() => {
        onFocus({ card: card.id, edit: true });
      }}
      onGraph={inPool ? onGraph : undefined}
      // 窓の中では上から。図の下では、隠れない所まで。図へ移ってきたときは、図のほうを見せる
      scroll={inPool ? 'start' : focus.arrived ? undefined : 'nearest'}
    />
  );
  if (!inPool) return about;
  return (
    <WorldModal
      label={card.name}
      onClose={() => {
        onFocus({});
      }}
    >
      {about}
    </WorldModal>
  );
}
