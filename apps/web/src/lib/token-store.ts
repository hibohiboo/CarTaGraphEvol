/** GitHub のトークン。この端末のブラウザにだけ置く */
const KEY = 'cartagraph.githubToken';

export const loadToken = (): string => localStorage.getItem(KEY) ?? '';
export const saveToken = (token: string): void => {
  localStorage.setItem(KEY, token.trim());
};
export const clearToken = (): void => {
  localStorage.removeItem(KEY);
};
