import { use } from 'react';
import { shareText, sizeText, type StorageUse as Use } from '../../lib/memories.ts';

/** 保存できる量のうち、どれだけ使っているか（#205）。読み終わるまでは、外の Suspense が待つ */
export function StorageUse({ use: asked }: { use: Promise<Use | undefined> }) {
  const u = use(asked);
  if (!u) return <p>このブラウザでは、量を調べられない。</p>;
  return (
    <p>
      {sizeText(u.usage)}を使用（約{sizeText(u.quota)}のうち{shareText(u)}）
    </p>
  );
}
