import { birthOf } from '@cartagraph/core/card/character.ts';
import type { Character } from '@cartagraph/core/card/types.ts';
import type { LogScene } from '@cartagraph/core/game/footprint/log.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { BirthStep } from '../features/create/BirthStep.tsx';
import { Greeting } from '../features/create/Greeting.tsx';
import { Guild, type GuildPeople } from '../features/home/guild/Guild.tsx';
import { leaveTo, type GuildPage } from '../features/home/useInnPage.ts';
import { playerIn, type Roster } from '@cartagraph/core/roster/roster.ts';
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
  onStart: (child: Character, told: LogScene[]) => void;
  onPlay: (scenario: Scenario, child: Character) => void;
  onBirth: (i: number, birth: string) => void;
}) {
  const at = playerIn(roster);
  const child = at === undefined ? undefined : roster.list[at];
  if (at === undefined || !child || page === 'guild-join') {
    return (
      <Greeting
        book={book}
        onDone={(made, told) => {
          leaveTo('guild');
          onStart(made, told);
        }}
        onCancel={() => {
          leaveTo(child ? 'guild' : 'door');
        }}
      />
    );
  }
  // はじめの特徴を選べるようになる前（#270）に始めた子供に聞く
  if (!birthOf(book, child)) {
    return (
      <BirthStep
        key={at}
        book={book}
        ask={`ネル：「${child.name}さんの冒険者証に、おうちを書くのを忘れていました。おうちは、どこですか？」`}
        onDone={(birth) => {
          onBirth(at, birth);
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
