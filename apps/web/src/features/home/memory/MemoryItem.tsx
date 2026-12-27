import type { Card } from '@cartagraph/core/card/types.ts';
import type { Memory } from '@cartagraph/schema/game/memory.ts';
import { Trail } from '../../../components/trail/Trail.tsx';

/** 同じ日に同じ冒険をしても見分けられるように、時刻まで出す */
const WHEN = new Intl.DateTimeFormat('ja-JP', { dateStyle: 'medium', timeStyle: 'short' });

const names = (cards: Card[]): string => cards.map((c) => `「${c.name}」`).join('');

/** 1つの冒険の記憶（#205）：題と結末と日付。開くと、カードと旅路ボードが見える。picked があれば、消すために選べる */
export function MemoryItem({
  memory: m,
  picked,
  onPick,
}: {
  memory: Memory;
  picked: boolean | undefined;
  onPick: () => void;
}) {
  const head = (
    <>
      <span className="memory-title">{m.title}</span>
      <span className="memory-end">
        <span>{m.end}</span>
        <time dateTime={m.at}>{WHEN.format(new Date(m.at))}</time>
      </span>
    </>
  );
  // 選んでいるあいだは、行のどこを押しても選べる
  if (picked !== undefined) {
    return (
      <li className="memory">
        <label>
          <input type="checkbox" checked={picked} onChange={onPick} />
          <span>{head}</span>
        </label>
      </li>
    );
  }
  return (
    <li className="memory">
      <details>
        <summary>{head}</summary>
        {m.kept.length > 0 ? (
          <p className="memory-cards">デッキに加えたカード：{names(m.kept)}</p>
        ) : null}
        {m.left.length > 0 ? (
          <p className="memory-cards">加えなかったカード：{names(m.left)}</p>
        ) : null}
        <Trail trail={m.trail} />
      </details>
    </li>
  );
}
