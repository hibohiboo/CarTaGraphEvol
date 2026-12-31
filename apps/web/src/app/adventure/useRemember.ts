import { useCallback, useState } from 'react';
import { memoriesOf, type Ending } from '@cartagraph/core/roster/memories.ts';
import { isNearFull, NEAR_NOTE } from '../../lib/storage-use.ts';
import { saveMemories, storageUse } from '../../lib/memory-store.ts';

const lostNote = (e: unknown): string =>
  e instanceof DOMException && e.name === 'QuotaExceededError'
    ? '記憶を残せる場所がいっぱいで、この冒険は残せなかった。冒険者証の「冒険の記憶」で、要らない記憶を消せる。'
    : 'この冒険は、記憶に残せなかった。';

async function save(ending: Ending): Promise<string | undefined> {
  try {
    await saveMemories(memoriesOf(ending, new Date().toISOString()));
  } catch (e) {
    return lostNote(e);
  }
  const use = await storageUse().catch(() => undefined);
  return isNearFull(use) ? NEAR_NOTE : undefined;
}

export function useRemember() {
  const [note, setNote] = useState<string>();
  const remember = useCallback((ending: Ending) => {
    void save(ending).then(setNote);
  }, []);
  return { note, remember };
}
