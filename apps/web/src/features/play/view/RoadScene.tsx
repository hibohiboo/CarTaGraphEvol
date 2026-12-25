import { useEffect } from 'react';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { Trail } from '../../../components/trail/Trail.tsx';

/** 旅路ボードを眺める画面（#213）。開いたら、いまいる場所（いちばん下）を見せる */
export function RoadScene({ trail, debug }: { trail: TrailScene[]; debug: boolean | undefined }) {
  useEffect(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    return () => {
      window.scrollTo(0, 0);
    };
  }, []);
  return (
    <div className="road">
      <Trail trail={trail} here debug={debug} />
    </div>
  );
}
