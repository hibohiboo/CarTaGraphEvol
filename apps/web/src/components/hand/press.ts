/** 素早い2度押しで、うっかり出さないための間（#129） */
export const PRESS_GUARD_MS = 300;

/** 選んだカードをもう一度押したら出す。出そうと思って押したカードが、引っ込まないようにする（#129） */
export function pressAction(selected: boolean, sinceSelect: number): 'select' | 'play' | 'none' {
  if (!selected) return 'select';
  return sinceSelect < PRESS_GUARD_MS ? 'none' : 'play';
}
