import { useLayoutEffect, useRef } from 'react';
import type { WorldCard } from '@cartagraph/core/world/world.ts';

/** 図で選んだカードの短い説明（#228）。図は動かさずに浮かべる。下に出すとカードを隠すときだけ、上に出す */
export function WorldPeek({
  card,
  onMore,
  onClose,
}: {
  card: WorldCard;
  onMore: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const node = document.querySelector(".world-node[aria-pressed='true']");
    const peek = ref.current;
    if (!node || !peek) return;
    const covers = node.getBoundingClientRect().bottom > peek.getBoundingClientRect().top;
    peek.classList.toggle('high', covers);
  }, []);
  return (
    <aside ref={ref} className="world-peek" aria-label={card.name}>
      <div>
        <b>{card.name}</b>
        <p>{card.text}</p>
      </div>
      <button type="button" onClick={onMore}>
        くわしく
      </button>
      <button type="button" className="modal-close" aria-label="選ぶのをやめる" onClick={onClose}>
        ×
      </button>
    </aside>
  );
}
