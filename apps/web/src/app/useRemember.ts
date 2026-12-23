import { useCallback, useState } from 'react';
import { isNearFull, memoriesOf, NEAR_NOTE, type Ending } from '../lib/memories.ts';
import { saveMemories, storageUse } from '../lib/memory-store.ts';

/** 残せなかったときの知らせ。いっぱいなら、そのわけも書く */
const lostNote = (e: unknown): string =>
  e instanceof DOMException && e.name === 'QuotaExceededError'
    ? '記憶を残せる場所がいっぱいで、この冒険は残せなかった。冒険者証の「冒険の記憶」で、要らない記憶を消せる。'
    : 'この冒険は、記憶に残せなかった。';

/** 残して、結末に出す知らせを返す。知らせることが無ければ undefined */
async function save(ending: Ending): Promise<string | undefined> {
  try {
    await saveMemories(memoriesOf(ending, new Date().toISOString()));
  } catch (e) {
    return lostNote(e);
  }
  const use = await storageUse().catch(() => undefined);
  return isNearFull(use) ? NEAR_NOTE : undefined;
}

/** 結末に着いた冒険を、行った全員の記憶に残す（#205）。note は、残せなかったときと、残りが少ないときの知らせ */
export function useRemember() {
  const [note, setNote] = useState<string>();
  const remember = useCallback((ending: Ending) => {
    void save(ending).then(setNote);
  }, []);
  return { note, remember };
}
