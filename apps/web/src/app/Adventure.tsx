import { useState, useSyncExternalStore } from 'react';
import { adopt } from '@cartagraph/core/card/features.ts';
import type { Card, Character, Face, Finds } from '@cartagraph/core/card/types.ts';
import type { LogScene } from '@cartagraph/core/game/footprint/log.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { Door } from '../features/home/inn/Door.tsx';
import { Create } from '../features/create/Create.tsx';
import { goInn, isGuildPage, leaveTo, pageFor, useInnPage } from '../features/home/useInnPage.ts';
import { Home } from '../features/home/Home.tsx';
import { Play, type Newcomers } from '../features/play/Play.tsx';
import {
  addTo,
  leaderOf,
  decideFinds,
  finishAdventure,
  joinRoster,
  partyOf,
  playAs,
  removeAt,
  startWith,
  toggleMember,
  withBirth,
  withFace,
  withIds,
  type Roster,
} from '@cartagraph/core/roster/roster.ts';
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
    told?: LogScene[];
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
        scenarios={scenarios}
        told={playing.told}
        onEnd={remember}
        onFinish={(ending) => {
          const at = new Date().toISOString();
          const next = finishAdventure(roster, ending, at, gmMode.load());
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
        onStart={(child, told) => {
          const made = { ...child, id: newId() };
          keep(startWith(roster, made));
          setPlaying({ scenario: opening, party: [made], from: 'guild', told });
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
