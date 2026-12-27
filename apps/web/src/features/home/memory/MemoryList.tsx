import { use, useState } from 'react';
import type { Memory } from '@cartagraph/schema/game/memory.ts';
import { NEAR } from '../../../lib/memories.ts';
import { MemoryItem } from './MemoryItem.tsx';

export interface Loaded {
  list: Memory[];
  near: boolean;
}

/**
 * 冒険の記憶の並び（#205）。「記憶を選んで消す」を押すと、行ごとに選ぶ印が出る。
 * 消すと元に戻せないので、確かめてから消す
 */
export function MemoryList({
  loaded,
  onRemove,
}: {
  loaded: Promise<Loaded>;
  onRemove: (ids: string[]) => Promise<void>;
}) {
  const { list, near } = use(loaded);
  // 消すために選んでいる記憶。選んでいないときは undefined
  const [picked, setPicked] = useState<string[]>();
  const [failed, setFailed] = useState(false);
  const remove = async (ids: string[]) => {
    const sure = window.confirm(
      `選んだ${String(ids.length)}件の記憶を消しますか？ 元には戻せません。デッキに加えたカードは残ります。`,
    );
    if (!sure) return;
    try {
      await onRemove(ids);
      setPicked(undefined);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };
  if (list.length === 0) return <p className="license-none">まだ無い</p>;
  return (
    <>
      {near ? <p className="memory-note">{NEAR}</p> : null}
      <ul className="memories">
        {list.map((m) => (
          <MemoryItem
            key={m.id}
            memory={m}
            picked={picked?.includes(m.id)}
            onPick={() => {
              setPicked((p = []) =>
                p.includes(m.id) ? p.filter((x) => x !== m.id) : [...p, m.id],
              );
            }}
          />
        ))}
      </ul>
      {picked ? (
        <div className="row memory-row">
          <button
            type="button"
            disabled={picked.length === 0}
            onClick={() => {
              void remove(picked);
            }}
          >
            選んだ記憶を消す
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setFailed(false);
              setPicked(undefined);
            }}
          >
            やめる
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="secondary memory-tidy"
          onClick={() => {
            setPicked([]);
          }}
        >
          記憶を選んで消す
        </button>
      )}
      {failed ? <p className="memory-note">消せなかった。もう一度試してください。</p> : null}
    </>
  );
}
