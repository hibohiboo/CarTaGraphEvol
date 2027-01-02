import { faceArtOf } from '../../../components/face/faces.ts';
import { Portrait } from '../../../components/face/Portrait.tsx';
import { Rising } from '../../../components/skill/Rising.tsx';
import { Talk } from '../../../components/talk/Talk.tsx';
import type { Waiting } from './waiting.ts';
import './night.css';

/** 冒険の合間に、レベルが上がった一人と話す（#454） */
export function Night({
  now,
  words,
  onPick,
}: {
  /** じかに開いたときだけ、だれも居ないことがある */
  now: Waiting | undefined;
  /** 名前とレベルから、その夜のひとことを引く */
  words: (name: string, level: number) => string | undefined;
  onPick: (i: number, id: string) => void;
}) {
  if (!now) return <p className="end-note">今夜は、レベルが上がった人はいない。</p>;
  const { i, ch, rise, fight, choices } = now;
  const said = words(rise.name, rise.level);
  return (
    <section key={rise.who} className="night" aria-label={`${rise.name}の夜`}>
      <div className="night-who">
        <Portrait art={faceArtOf(ch)} />
        <h2>
          {rise.name}
          <br />
          レベル {rise.level}
        </h2>
      </div>
      {said ? (
        <Talk lines={[{ kind: 'line', text: `${rise.name}：「${said}」` }]} party={[ch]} />
      ) : null}
      <Rising
        rise={rise}
        fight={fight}
        choices={choices}
        onPick={(id) => {
          onPick(i, id);
        }}
      />
    </section>
  );
}
