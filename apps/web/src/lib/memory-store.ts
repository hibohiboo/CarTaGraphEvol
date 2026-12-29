import { memorySchema, type Memory } from '@cartagraph/schema/game/memory.ts';
import { readEach } from '@cartagraph/schema/read.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import { leftOf } from '@cartagraph/core/roster/memories.ts';
import type { StorageUse } from './storage-use.ts';

/** 記憶が増えても名簿を保存できなくならないように、名簿（localStorage）とは分ける（決定 0048） */

const STORE = 'memories';
const BY_WHO = 'who';

const resultOf = <T>(req: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    req.addEventListener('success', () => {
      resolve(req.result);
    });
    req.addEventListener('error', () => {
      reject(req.error ?? new Error('記憶を読み書きできません'));
    });
  });

let opened: Promise<IDBDatabase> | undefined;

/** 開けなかったら、次にもう一度試す */
function open(): Promise<IDBDatabase> {
  opened ??= connect().catch((e: unknown) => {
    opened = undefined;
    throw e;
  });
  return opened;
}

async function connect(): Promise<IDBDatabase> {
  const req = indexedDB.open('cartagraph', 1);
  req.addEventListener('upgradeneeded', () => {
    req.result.createObjectStore(STORE, { keyPath: 'id' }).createIndex(BY_WHO, BY_WHO);
  });
  const db = await resultOf(req);
  // ほかのタブが新しい形に作り直すときや、ブラウザが閉じたときは、閉じて開き直す
  const drop = () => {
    db.close();
    opened = undefined;
  };
  db.addEventListener('versionchange', drop);
  db.addEventListener('close', drop);
  return db;
}

/** 1つでも書けなければ、どれも書かずに失敗する */
async function write(work: (store: IDBObjectStore) => void): Promise<void> {
  const tx = (await open()).transaction(STORE, 'readwrite');
  const finished = new Promise<void>((resolve, reject) => {
    tx.addEventListener('complete', () => {
      resolve();
    });
    tx.addEventListener('abort', () => {
      reject(tx.error ?? new Error('記憶を残せません'));
    });
  });
  work(tx.objectStore(STORE));
  await finished;
}

export const saveMemories = (list: Memory[]): Promise<void> =>
  write((store) => {
    for (const m of list) store.put(m);
  });

export async function loadMemories(who: string): Promise<Memory[]> {
  const store = (await open()).transaction(STORE).objectStore(STORE);
  return readEach(memorySchema, await resultOf(store.index(BY_WHO).getAll(who))) ?? [];
}

/** 記憶を消していれば、何もしない */
export async function noteKept(id: string, found: Card[], kept: Card[]): Promise<void> {
  const store = (await open()).transaction(STORE).objectStore(STORE);
  const old = readEach(memorySchema, [await resultOf(store.get(id))])?.[0];
  if (old) await saveMemories([{ ...old, kept, left: leftOf(found, kept) }]);
}

export const removeMemories = (ids: string[]): Promise<void> =>
  write((store) => {
    for (const id of ids) store.delete(id);
  });

export async function forget(who: string): Promise<void> {
  const store = (await open()).transaction(STORE).objectStore(STORE);
  const keys = await resultOf(store.index(BY_WHO).getAllKeys(who));
  await write((s) => {
    for (const k of keys) s.delete(k);
  });
}

/** 答えないブラウザなら undefined */
export async function storageUse(): Promise<StorageUse | undefined> {
  if (!('storage' in navigator)) return undefined;
  const { usage, quota } = await navigator.storage.estimate();
  return usage === undefined || !quota ? undefined : { usage, quota };
}
