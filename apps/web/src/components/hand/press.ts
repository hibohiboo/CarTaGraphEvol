/** カードを選んですぐの、もう一度押しても出さない間（ミリ秒）。素早い2度押しで、うっかり出さないため（#129） */
export const PRESS_GUARD_MS = 300;

/**
 * カードを押したときにすること（#129）。選んでいないカードなら選ぶ。
 * 選んだカードをもう一度押したら出す（出そうと思って押したカードが、引っ込まないように）。選んだ直後なら何もしない
 */
export function pressAction(selected: boolean, sinceSelect: number): 'select' | 'play' | 'none' {
  if (!selected) return 'select';
  return sinceSelect < PRESS_GUARD_MS ? 'none' : 'play';
}
