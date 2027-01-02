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
  ...part(a.strip, (n) => `敵の防御−${n}（このラウンド）`),
  ...part(a.ward, (n) => `敵に狙われ、次のダメージ−${n}`),
  ...(a.pierce ? ['防御を無視'] : []),
  ...(a.blind ? ['敵の次の攻撃を外させる'] : []),
  ...(a.dodge ? ['敵に狙われ、次の攻撃をかわす'] : []),
  ...(a.cue ? ['次の仲間の攻撃が、必ず当たる'] : []),
  ...part(a.edge, (n) => `戦闘のあいだ、全員のダメージ＋${n}`),
  ...part(a.light, (n) => `戦闘のあいだ、全員の命中＋${n}`),
];

const costOf = (a: Act): string =>
  [...part(a.mp, (n) => `MP ${n}`), ...part(a.hp, (n) => `HP ${n}`)].join('・');

export const countLabel = (a: Act): string => `${String(a.count)}カウント`;

export const actLabel = (a: Act): string => `${a.kind}・${countLabel(a)}`;

/** 技のカードの下に出す、効き目と払うもの */
export const actNotes = (a: Act): string[] => [
  ...(a.damage > 0 ? [`ダメージ ${String(a.damage)}`] : []),
  ...effectsOf(a),
  ...(a.once ? ['1戦闘に1回'] : []),
  ...part(a.perRound, (n) => `1ラウンドに${n}回`),
  ...(costOf(a) ? [`払う：${costOf(a)}`] : []),
];

export const xpNote = (xp: number): string => `経験点 ${String(xp)}`;
