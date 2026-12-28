export const signed = (n: number): string => (n >= 0 ? `＋${String(n)}` : `−${String(-n)}`);
