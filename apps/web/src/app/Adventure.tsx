import { useState, useSyncExternalStore } from 'react';
import { adopt } from '@cartagraph/core/card/features.ts';
import type { Card, Character, Face, Finds } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { Door } from '../features/home/inn/Door.tsx';
import { Create } from '../features/create/Create.tsx';
import { goInn, isGuildPage, leaveTo, pageFor, useInnPage } from '../features/home/useInnPage.ts';
import { Home } from '../features/home/Home.tsx';
import { Play, type Newcomers } from '../features/play/Play.tsx';
import {
  addTo,
  bury,
  leaderOf,
  decideFinds,
  fileEnding,
  holdFinds,
  joinRoster,
  keepKeepsakes,
  partyOf,
  playAs,
  removeAt,
  startWith,
  toggleMember,
  withBirth,
  withFace,
  withIds,
  type Roster,
} from '../lib/roster.ts';
import { newId } from '../lib/id.ts';
import { forget, noteKept } from '../lib/memory-store.ts';
import { debugMode, gmMode, subscribeModes } from '../lib/mode-store.ts';
import { loadRoster, saveRoster } from '../lib/roster-store.ts';
import { book, coming, opening, scenarios } from './data.ts';
import { useRemember } from './useRemember.ts';
import { GmSceneEditor } from './GmSceneEditor.tsx';
import { Barn } from './Barn.tsx';

/** #205 より前に登録した冒険者には、番号が無い */
function loadRosterWithIds(): Roster {
  const r = loadRoster(book);
  const named = withIds(r, newId);
  if (named !== r) saveRoster(named);
  return named;
}

/** 機能どうしは互いを知らないので、ここ（app）で組み合わせる */
export function Adventure() {
  const [roster, setRoster] = useState(loadRosterWithIds);
  const { note, remember } = useRemember();
  const gm = useSyncExternalStore(subscribeModes, gmMode.load);
  const page = pageFor(useInnPage(), gm);
  // 仲間が名簿に加わっても、遊んでいるあいだのパーティーは替えない
  const [playing, setPlaying] = useState<{
    scenario: Scenario;
    party: Character[];
    from: 'guild' | 'board';
  }>();
  const [newcomers, setNewcomers] = useState<Newcomers>();
  const character = leaderOf(roster);
  const keep = (r: Roster) => {
    const named = withIds(r, newId);
    saveRoster(named);
    setRoster(named);
  };

  if (playing) {
    return (
      <Play
        book={book}
        party={playing.party}
        scenario={playing.scenario}
        onEnd={remember}
        onFinish={(ending) => {
          const { deadIds, members, scenario, beat, title, end } = ending;
          const who = members.flatMap((m) => m.id ?? []);
          const last = { title, end, at: new Date().toISOString() };
          const trial = gmMode.load();
          // GM モードで試したときや、シーンを直して着いたときは、依頼を済ませず（#211）、亡くなっても名簿に残す（#259）
          const filed = trial ? roster : fileEnding(roster, { scenario, beat, who, ...last });
          // 亡くなった人にも思い出のカードが残るように、「旅の終わり」に移す前に渡す（#222）
          const next = holdFinds(
            bury(keepKeepsakes(filed, ending), trial ? [] : deadIds, last),
            ending,
          );
          if (next !== roster) keep(next);
        }}
        note={note}
        debug={debugMode.load()}
        SceneEditor={gm ? GmSceneEditor : undefined}
        onBack={() => {
          setPlaying(undefined);
          // 遊んでいるあいだに「戻る」を押すと、URL だけが前のページに変わっている
          if (page !== playing.from) goInn(playing.from);
          window.scrollTo(0, 0);
        }}
        newcomers={newcomers}
        onJoin={(joined, run) => {
          const next = joinRoster(roster, joined);
          if (next === roster) return;
          keep(next);
          setNewcomers({ run, names: next.list.slice(roster.list.length).map((c) => c.name) });
        }}
        onAdopt={(by, cards, shown) => {
          const id = playing.party[by]?.id;
          if (id) keep(decideFinds(roster, id, shown, cards));
          // 「もう一度」で、加えたカードを持って遊べるように、遊んでいるパーティーにも加える（#201）
          const party = playing.party.map((c, j) => (j === by ? cards.reduce(adopt, c) : c));
          setPlaying({ ...playing, party });
        }}
      />
    );
  }
  if (page === 'door') {
    return <Door tavern={gm} onEnter={goInn} />;
  }
  const people = {
    onFace: (i: number, face: Face) => {
      keep(withFace(roster, i, face));
    },
    onDecide: async (who: string, { id, cards }: Finds, picked: Card[]) => {
      keep(decideFinds(roster, who, cards, picked));
      // 書き足せなくても、カードはデッキに入っているので、知らせない
      await noteKept(id, cards, picked).catch(() => undefined);
    },
    onRemove: (i: number) => {
      const { name, id } = roster.list[i] ?? {};
      const sure = window.confirm(
        `${String(name)}を名簿から外しますか？ 冒険者証と、冒険の記憶も無くなります。`,
      );
      if (sure) {
        keep(removeAt(roster, i));
        // 消せなくても、だれの記憶としても出てこないので、知らせない
        if (id) void forget(id).catch(() => undefined);
        // 下の「名簿から外す」を続けて押して、次の人まで外さないように、上へ戻す
        window.scrollTo(0, 0);
      }
      return sure;
    },
  };
  if (isGuildPage(page)) {
    return (
      <Barn
        page={page}
        roster={roster}
        {...people}
        onStart={(child) => {
          const made = { ...child, id: newId() };
          keep(startWith(roster, made));
          setPlaying({ scenario: opening, party: [made], from: 'guild' });
        }}
        onBirth={(i, birth) => {
          keep(withBirth(roster, i, birth));
        }}
        onWho={(i) => {
          keep(playAs(roster, i));
        }}
        onPlay={(scenario, child) => {
          setPlaying({ scenario, party: [child], from: 'guild' });
          window.scrollTo(0, 0);
        }}
      />
    );
  }
  const onlyGone = !character && roster.gone !== undefined;
  if ((!character && !onlyGone) || page === 'join') {
    return (
      <Create
        book={book}
        deal={Boolean(character)}
        onDone={(made) => {
          keep(addTo(roster, made));
          leaveTo(character ? 'ledger' : 'top');
        }}
        onCancel={() => {
          leaveTo(character ? 'ledger' : 'door');
        }}
      />
    );
  }
  return (
    <Home
      page={onlyGone ? 'gone' : page}
      book={book}
      roster={roster}
      scenarios={scenarios}
      coming={coming}
      onPlay={(s) => {
        setPlaying({ scenario: s, party: partyOf(roster), from: 'board' });
        window.scrollTo(0, 0);
      }}
      onToggle={(i) => {
        keep(toggleMember(roster, i));
      }}
      {...people}
    />
  );
}
