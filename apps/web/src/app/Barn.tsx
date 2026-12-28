import { birthOf } from '@cartagraph/core/card/character.ts';
import type { Character } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { AskBirth } from '../features/create/AskBirth.tsx';
import { Greeting } from '../features/create/Greeting.tsx';
import { Guild, type GuildPeople } from '../features/home/guild/Guild.tsx';
import { leaveTo, type GuildPage } from '../features/home/useInnPage.ts';
import { playerIn, type Roster } from '../lib/roster.ts';
import { book, scenarios } from './data.ts';

export function Barn({
  page,
  roster,
  onStart,
  onPlay,
  onBirth,
  ...people
}: GuildPeople & {
  page: GuildPage;
  roster: Roster;
  onStart: (child: Character) => void;
  onPlay: (scenario: Scenario, child: Character) => void;
  onBirth: (i: number, birth: string) => void;
}) {
  const at = playerIn(roster);
  const child = at === undefined ? undefined : roster.list[at];
  if (at === undefined || !child || page === 'guild-join') {
    return (
      <Greeting
        book={book}
        onDone={(made) => {
          leaveTo('guild');
          onStart(made);
        }}
        onCancel={() => {
          leaveTo(child ? 'guild' : 'door');
        }}
      />
    );
  }
  if (!birthOf(book, child)) {
    return (
      <AskBirth
        key={at}
        book={book}
        name={child.name}
        onDone={(birth) => {
          onBirth(at, birth);
          window.scrollTo(0, 0);
        }}
        onCancel={() => {
          leaveTo('door');
        }}
      />
    );
  }
  return (
    <Guild
      page={page}
      book={book}
      roster={roster}
      at={at}
      scenarios={scenarios}
      onPlay={(s) => {
        onPlay(s, child);
      }}
      {...people}
    />
  );
}
