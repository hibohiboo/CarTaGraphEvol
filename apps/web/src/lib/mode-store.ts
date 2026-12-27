/**
 * この端末のブラウザにだけ置く、作る人向けの切り替え：
 * デバッグモード（#165・#167）と、GM モード（シナリオを書く「シナリオ編集」と、遊んでいる途中の「シーンを直す」を出す。#168）。
 * 切り替えたら、見ている画面（下のナビなど）に知らせる
 */
const listeners = new Set<() => void>();

function modeOf(key: string) {
  return {
    load: (): boolean => localStorage.getItem(key) === 'on',
    save: (on: boolean): void => {
      if (on) localStorage.setItem(key, 'on');
      else localStorage.removeItem(key);
      for (const l of listeners) l();
    },
  };
}

export const debugMode = modeOf('cartagraph.debug');
export const gmMode = modeOf('cartagraph.gm');

/** 切り替えを見張る（useSyncExternalStore に渡す）。返す関数で見張るのをやめる */
export function subscribeModes(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
