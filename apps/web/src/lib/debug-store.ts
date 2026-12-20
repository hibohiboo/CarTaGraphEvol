/** デバッグモード（#165）。この端末のブラウザにだけ置く */
const KEY = 'cartagraph.debug';

export const loadDebug = (): boolean => localStorage.getItem(KEY) === 'on';
export const saveDebug = (on: boolean): void => {
  if (on) localStorage.setItem(KEY, 'on');
  else localStorage.removeItem(KEY);
};
