import type { ReactNode } from 'react';
import type { Face } from '@cartagraph/core/card/types.ts';
import { FacePicker } from '../face/FacePicker.tsx';
import { Portrait } from '../face/Portrait.tsx';
import './license.css';

/** 冒険者証の上の段：顔（#193）と、名前・素性。onFace があれば、顔を変えられる */
export function LicenseHead({
  top,
  name,
  meta,
  face,
  onFace,
}: {
  top: string;
  name: string;
  /** 生まれと職業、仲間なら紹介 */
  meta: ReactNode;
  face?: Face | undefined;
  onFace?: ((face: Face) => void) | undefined;
}) {
  return (
    <>
      <div className="license-head">
        <Portrait face={face} />
        <div>
          <p className="license-top">{top}</p>
          <p className="license-name">{name}</p>
          <p className="license-meta">{meta}</p>
        </div>
      </div>
      {onFace ? (
        <details className="license-face">
          <summary>顔を変える</summary>
          <FacePicker face={face} onPick={onFace} />
        </details>
      ) : null}
    </>
  );
}
