type Child = Node | string | null | undefined | false;

/** 属性は文字列。onclick だけは関数を受ける */
type Props = Record<string, string | ((e: Event) => void) | undefined>;

/**
 * 要素を作る小さな関数。文字は textContent で入れる（Issue の題など、外から来た文字を HTML として扱わない）。
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'onclick' && typeof v === 'function') el.addEventListener('click', v);
    else if (typeof v === 'string') el.setAttribute(k, v);
  }
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return el;
}
