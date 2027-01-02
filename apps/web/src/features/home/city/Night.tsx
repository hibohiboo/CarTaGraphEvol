import { skillsOf, unheardOf } from '@cartagraph/core/card/growth.ts';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { Roster } from '@cartagraph/core/roster/roster.ts';
import { faceArtOf } from '../../../components/face/faces.ts';
import { Portrait } from '../../../components/face/Portrait.tsx';
import { Rising } from '../../../components/skill/Rising.tsx';
import { Talk } from '../../../components/talk/Talk.tsx';
import './night.css';

export interface NightActs {
  onPick: (i: number, id: string) => void;
  /** その人の話を聞き終えた */
  onHeard: (i: number) => void;
}

/** 冒険の合間に、レベルが上がった人と一人ずつ話す（#454）。だれも居なければ、街から入れない */
export function Night({
  book,
  roster,
  words,
  onPick,
  onHeard,
  onDone,
}: NightActs & {
  book: CharacterBook;
  roster: Roster;
  /** 名前とレベルから、その夜のひとことを引く */
  words: (name: string, level: number) => string | undefined;
  /** 最後の人の話を聞き終えた */
  onDone: () => void;
}) {
  const waiting = roster.party.flatMap((i) => {
    const ch = roster.list[i];
    const rise = ch && unheardOf(book, ch);
    return rise ? [{ i, ch, rise }] : [];
  });
  const [now, next] = waiting;
  if (!now) return <p className="end-note">今夜は、レベルが上がった人はいない。</p>;
  const { i, ch, rise } = now;
  const choices = skillsOf(book, ch)?.choices ?? [];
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
        choices={choices}
        onPick={(id) => {
          onPick(i, id);
        }}
      />
      {choices.length > 0 ? null : (
        <button
          type="button"
          onClick={() => {
            onHeard(i);
            if (!next) onDone();
            window.scrollTo(0, 0);
          }}
        >
          {next ? `次は、${next.rise.name}` : '夜を終える'}
        </button>
      )}
    </section>
  );
}
