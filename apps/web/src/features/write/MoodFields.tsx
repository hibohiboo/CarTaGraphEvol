import { useState } from 'react';
import { MOOD_MAX, MOODS_MAX } from '@cartagraph/schema/game/scenario.ts';

/** 雰囲気の言葉の欄（#187）：3つまで。空の欄は無いものとして、詰めて渡す */
export function MoodFields({
  moods,
  onChange,
}: {
  moods: string[];
  onChange: (moods: string[]) => void;
}) {
  // 途中の欄を空にしても、ほかの欄の言葉が動かないように、欄の並びはここで持つ
  const [slots, setSlots] = useState(() =>
    Array.from({ length: MOODS_MAX }, (_, i) => moods[i] ?? ''),
  );
  return (
    <fieldset className="mood-fields">
      <legend className="field-label">雰囲気（{MOOD_MAX}文字まで。カードには最初の1つ）</legend>
      {slots.map((mood, i) => (
        <input
          // 欄は増えも並び替わりもしない
          key={`mood-${String(i)}`}
          aria-label={`雰囲気${String(i + 1)}`}
          value={mood}
          maxLength={MOOD_MAX}
          onChange={(e) => {
            const next = slots.map((m, j) => (j === i ? e.target.value : m));
            setSlots(next);
            onChange(next.map((m) => m.trim()).filter((m) => m !== ''));
          }}
        />
      ))}
    </fieldset>
  );
}
