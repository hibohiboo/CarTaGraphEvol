import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import type { World, WorldCard } from '@cartagraph/core/world/world.ts';
import { Modal } from '../../components/modal/Modal.tsx';
import { WorldForm } from './edit/WorldForm.tsx';
import { WorldDetail } from './WorldDetail.tsx';
import { WorldPeek } from './WorldPeek.tsx';

/** 目立たせているもの。カードかタグの、どちらか1つ */
export interface Focus {
  card?: string;
  tag?: string;
  /** 図の上に、詳しい窓を出しているか。カードプールでは、選んだらいつも出す */
  open?: boolean;
  /** カードを直すフォームを出しているか */
  edit?: boolean;
}

/** 選んだカードのこと：詳しい欄か、直すフォーム。カードプールでは窓を重ねる。図では、強調を隠さないように短い説明だけを浮かべ、「くわしく」で窓を出す（#228）。どちらも、見ていた位置は動かさない */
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
