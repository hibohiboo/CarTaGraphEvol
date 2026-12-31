import { useId } from 'react';
import type { Face } from '@cartagraph/core/card/types.ts';
import { FACES, facesIn, type FaceArts } from './faces.ts';
import { Portrait } from './Portrait.tsx';
import './face.css';

export function FacePicker({
  face,
  arts = FACES,
  onPick,
}: {
  face?: Face | undefined;
  arts?: FaceArts;
  onPick: (f: Face) => void;
}) {
  const name = useId();
  return (
    <fieldset className="face-picker">
      <legend>顔</legend>
      {facesIn(arts).map(({ id: f, label, art }) => (
        <label key={f}>
          <input
            type="radio"
            name={name}
            checked={f === face}
            onChange={() => {
              onPick(f);
            }}
          />
          <Portrait art={art} />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
