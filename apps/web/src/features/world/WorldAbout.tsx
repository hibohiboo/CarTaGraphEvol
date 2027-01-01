import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import type { WorldCampaign } from '@cartagraph/core/world/campaign.ts';
import type { World, WorldCard } from '@cartagraph/core/world/world.ts';
import { Modal } from '../../components/modal/Modal.tsx';
import { WorldForm } from './edit/WorldForm.tsx';
import { WorldDetail } from './detail/WorldDetail.tsx';
import { WorldPeek } from './WorldPeek.tsx';

export interface Focus {
  card?: string;
  /** カードプールでは、選んだらいつも出す */
  open?: boolean;
  edit?: boolean;
}

/** 図では、強調を隠さないように短い説明だけを浮かべ、「くわしく」で窓を出す（#228） */
export function WorldAbout({
  card,
  world,
  scenarios,
  campaigns,
  inPool,
  focus,
  onFocus,
  onChange,
  onGraph,
}: {
  card: WorldCard;
  world: World;
  scenarios: Scenario[];
  campaigns: WorldCampaign[];
  inPool: boolean;
  focus: Focus;
  onFocus: (focus: Focus) => void;
  onChange: (world: World) => void;
  onGraph: () => void;
}) {
  if (!inPool && !focus.open && !focus.edit) {
    return (
      <WorldPeek
        key={card.id}
        card={card}
        onMore={() => {
          onFocus({ card: card.id, open: true });
        }}
        onClose={() => {
          onFocus({});
        }}
      />
    );
  }
  const about = focus.edit ? (
    <WorldForm
      key={card.id}
      card={card}
      world={world}
      scenarios={scenarios}
      campaigns={campaigns}
      onChange={onChange}
      onRemove={(next) => {
        onChange(next);
        onFocus({});
      }}
      onClose={() => {
        onFocus({ card: card.id, open: true });
      }}
    />
  ) : (
    <WorldDetail
      key={card.id}
      card={card}
      world={world}
      scenarios={scenarios}
      onPick={(id) => {
        onFocus({ card: id, open: true });
      }}
      onEdit={() => {
        onFocus({ card: card.id, edit: true });
      }}
      onGraph={inPool ? onGraph : undefined}
    />
  );
  return (
    <Modal
      label={card.name}
      onClose={() => {
        // 図では、カードを選んだままにする
        onFocus(inPool ? {} : { card: card.id });
      }}
    >
      {about}
    </Modal>
  );
}
