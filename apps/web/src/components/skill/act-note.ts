import type { Act } from '@cartagraph/core/card/types.ts';
import { signed } from '@cartagraph/core/signed.ts';

const part = (n: number | undefined, text: (n: string) => string): string[] =>
  n ? [text(String(n))] : [];

/** ダメージのほかに起きること */
const effectsOf = (a: Act): string[] => [
  ...(a.all ? ['敵の全員に'] : []),
  ...(a.sure && a.damage > 0 ? ['必ず当たる'] : []),
  ...(a.hit ? [`命中${signed(a.hit)}`] : []),
  ...part(a.slow, (n) => `敵のカウント−${n}`),
  ...part(a.strip, (n) => `このラウンド、敵の守り−${n}`),
  ...part(a.ward, (n) => `敵に狙われ、次のダメージ−${n}`),
  ...part(a.heal, (n) => `HP ${n} 回復`),
  ...part(a.light, (n) => `戦闘のあいだ、全員の命中＋${n}`),
];

const costOf = (a: Act): string =>
  [...part(a.mp, (n) => `MP ${n}`), ...part(a.hp, (n) => `HP ${n}`)].join('・');

export const actLabel = (a: Act): string => `${a.kind}・${String(a.count)}カウント`;

/** 技のカードの下に出す、効き目と払うもの */
export const actNotes = (a: Act): string[] => [
  ...(a.damage > 0 ? [`ダメージ ${String(a.damage)}`] : []),
  ...effectsOf(a),
  ...(costOf(a) ? [`払う：${costOf(a)}`] : []),
];

export const xpNote = (xp: number): string => `経験点 ${String(xp)}`;
