import { useId } from 'react';
import type { Face } from '@cartagraph/core/card/types.ts';
import type { Art } from '../credit/credit.ts';
import { FACE_IDS, FACES } from './faces.ts';
import { Portrait } from './Portrait.tsx';
import './face.css';

export function FacePicker({
  face,
  arts = FACES,
  onPick,
}: {
  face?: Face | undefined;
  arts?: Record<Face, Art>;
  onPick: (f: Face) => void;
}) {
  const name = useId();
  return (
    <fieldset className="face-picker">
      <legend>顔</legend>
      {FACE_IDS.map((f) => (
        <label key={f}>
          <input
            type="radio"
            name={name}
            checked={f === face}
            onChange={() => {
              onPick(f);
            }}
          />
          <Portrait art={arts[f]} />
          {FACES[f].label}
        </label>
      ))}
    </fieldset>
  );
}
