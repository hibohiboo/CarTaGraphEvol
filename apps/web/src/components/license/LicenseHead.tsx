import type { ReactNode } from 'react';
import type { Face } from '@cartagraph/core/card/types.ts';
import type { Art } from '../credit/credit.ts';
import { FacePicker } from '../face/FacePicker.tsx';
import { Portrait } from '../face/Portrait.tsx';
import './license.css';

export function LicenseHead({
  top,
  name,
  meta,
  epithet,
  face,
  arts,
  onFace,
}: {
  top: string;
  name: string;
  meta: ReactNode;
  /** 二つ名（決定 0066） */
  epithet?: string | undefined;
  face?: Face | undefined;
  arts: Record<Face, Art>;
  onFace?: ((face: Face) => void) | undefined;
}) {
  return (
    <>
      <div className="license-head">
        <Portrait art={face && arts[face]} />
        <div>
          <p className="license-top">{top}</p>
          {epithet ? <p className="license-epithet">{epithet}</p> : null}
          <p className="license-name">{name}</p>
          <p className="license-meta">{meta}</p>
        </div>
      </div>
      {onFace ? (
        <details className="license-face">
          <summary>顔を変える</summary>
          <FacePicker face={face} arts={arts} onPick={onFace} />
        </details>
      ) : null}
    </>
  );
}
