/** バイト。どちらも、ブラウザが答える概算 */
export interface StorageUse {
  usage: number;
  quota: number;
}

/** 人間の注文で決めた割合 */
const NEARLY_FULL_SHARE = 0.7;

export const isNearFull = (u: StorageUse | undefined): boolean =>
  u !== undefined && u.usage >= u.quota * NEARLY_FULL_SHARE;

export const NEARLY_FULL_NOTE = '記憶を残せる場所が、少なくなってきた。';
export const NEAR_NOTE = `${NEARLY_FULL_NOTE}冒険者証の「冒険の記憶」で、要らない記憶を消せる。`;

const UNITS = [
  { size: 1e9, name: 'GB' },
  { size: 1e6, name: 'MB' },
];

export function sizeText(bytes: number): string {
  const unit = UNITS.find((u) => bytes >= u.size);
  return unit ? `${(bytes / unit.size).toFixed(1)}${unit.name}` : '1MB未満';
}

export function shareText({ usage, quota }: StorageUse): string {
  const share = Math.floor((usage / quota) * 100);
  return share >= 1 ? `${String(share)}%` : '1%未満';
}
