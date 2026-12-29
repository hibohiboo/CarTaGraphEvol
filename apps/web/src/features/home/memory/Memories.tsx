import { startTransition, Suspense, useState } from 'react';
import { newestFirst } from '@cartagraph/core/roster/memories.ts';
import { isNearFull } from '../../../lib/storage-use.ts';
import { ErrorBoundary } from '../../../lib/ErrorBoundary.tsx';
import { loadMemories, removeMemories, storageUse } from '../../../lib/memory-store.ts';
import { MemoryList, type Loaded } from './MemoryList.tsx';
import './memory.css';

async function load(who: string): Promise<Loaded> {
  const [list, use] = await Promise.all([loadMemories(who), storageUse().catch(() => undefined)]);
  return { list: newestFirst(list), near: isNearFull(use) };
}

export function Memories({ who }: { who: string }) {
  // 開いたときに1回だけ読み始める。消したら読み直す
  const [loaded, setLoaded] = useState(() => load(who));
  return (
    <>
      <p className="lbl">冒険の記憶</p>
      <ErrorBoundary renderError={() => <p className="license-none">思い出せなかった</p>}>
        <Suspense fallback={<p className="license-none">思い出している…</p>}>
          <MemoryList
            loaded={loaded}
            onRemove={async (ids) => {
              await removeMemories(ids);
              startTransition(() => {
                setLoaded(load(who));
              });
            }}
          />
        </Suspense>
      </ErrorBoundary>
    </>
  );
}
