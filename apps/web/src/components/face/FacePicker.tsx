import { useId } from 'react';
import type { Face } from '@cartagraph/core/card/types.ts';
import { FACE_IDS, FACES, NO_FACE } from './faces.ts';
import { Portrait } from './Portrait.tsx';
import './face.css';

/** 顔を1つ選ぶ（#193）。登録と、冒険者証の「顔を変える」で使う */
export function FacePicker({
  face = NO_FACE,
  onPick,
}: {
  face?: Face | undefined;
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
          <Portrait face={f} />
          {FACES[f].label}
        </label>
      ))}
    </fieldset>
  );
}
