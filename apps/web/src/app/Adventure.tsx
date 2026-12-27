import { useState } from 'react';
import { adopt } from '@cartagraph/core/card/features.ts';
import type { Character } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { Door } from '../features/home/inn/Door.tsx';
import { goInn, leaveTo, useInnPage } from '../features/home/useInnPage.ts';
import { Home } from '../features/home/Home.tsx';
import { Play, type Newcomers } from '../features/play/Play.tsx';
import {
  addTo,
  bury,
  currentOf,
  decideFinds,
  fileEnding,
  holdFinds,
  joinRoster,
  keepKeepsakes,
  partyOf,
  removeAt,
  startWith,
  toggleMember,
  withFace,
  withIds,
  type Roster,
} from '../lib/roster.ts';
import { newId } from '../lib/id.ts';
import { forget, noteKept } from '../lib/memory-store.ts';
import { debugMode, gmMode } from '../lib/mode-store.ts';
import { loadRoster, saveRoster } from '../lib/roster-store.ts';
import { book, coming, opening, scenarios } from './data.ts';
import { useRemember } from './useRemember.ts';
import { GmSceneEditor } from './GmSceneEditor.tsx';
import { Join } from './Join.tsx';

/** 名簿を読む。番号の無い冒険者（#205 より前に登録した人）がいれば、番号を付けて残す */
function loadNamed(): Roster {
  const r = loadRoster(book);
  const named = withIds(r, newId);
  if (named !== r) saveRoster(named);
  return named;
}

/**
 * 「遊ぶ」：酒場のカードを押すと酒場に入る（#195）。キャラクターを作る・冒険者証・シナリオを遊ぶ、の3つの機能をつなぐ。
 * 機能どうしは互いを知らないので、ここ（app）で組み合わせる。
 * 冒険者は名簿で何人も持て（#132）、4人までのパーティーを組める（#147）。シナリオはパーティーで遊ぶ。名簿が空か、新しく登録するときは作る。いれば冒険者の酒場で冒険者とシナリオを選ぶ。
 */
export function Adventure() {
  const [roster, setRoster] = useState(loadNamed);
  const { note, remember } = useRemember();
  const page = useInnPage();
  // 遊んでいるシナリオと、始めたときのパーティー（#147）。仲間が名簿に加わっても、遊んでいるあいだは替えない。
  const [playing, setPlaying] = useState<{
    scenario: Scenario;
    party: Character[];
  }>();
  const [newcomers, setNewcomers] = useState<Newcomers>();
  const character = currentOf(roster);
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
          const { dead, members, scenario, beat, title, end } = ending;
          const who = members.flatMap((m) => m.id ?? []);
          const last = { title, end, at: new Date().toISOString() };
          // GM モードで試したときや、シーンを直して着いたときは、依頼を済ませない（#211）
          const filed = gmMode.load()
            ? roster
            : fileEnding(roster, { scenario, beat, who, ...last });
          // 亡くなった人にも思い出のカードが残るように、「旅の終わり」に移す前に渡す（#222）
          const next = holdFinds(bury(keepKeepsakes(filed, ending), dead, last), ending);
          if (next !== roster) keep(next);
        }}
        note={note}
        debug={debugMode.load()}
        SceneEditor={gmMode.load() ? GmSceneEditor : undefined}
        onBack={() => {
          setPlaying(undefined);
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
    return (
      <Door
        onEnter={() => {
          goInn('top');
        }}
      />
    );
  }
  // みな旅を終えていて、名簿にだれもいなければ（#209）、「旅の終わり」を見せ、そこから登録する
  const onlyGone = !character && roster.gone !== undefined;
  if ((!character && !onlyGone) || page === 'join') {
    return (
      <Join
        deal={Boolean(character)}
        onDone={(made) => {
          keep(addTo(roster, made));
          leaveTo(character ? 'ledger' : 'top');
        }}
        onStart={(child) => {
          const made = { ...child, id: newId() };
          keep(startWith(roster, made));
          // 話を終えるかやめたら、シナリオ選び（掲示板）に出る
          leaveTo('board');
          setPlaying({ scenario: opening, party: [made] });
        }}
        onCancel={() => {
          // 一人目の登録をやめたら、酒場の外へ戻る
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
        setPlaying({ scenario: s, party: partyOf(roster) });
        window.scrollTo(0, 0);
      }}
      onToggle={(i) => {
        keep(toggleMember(roster, i));
      }}
      onFace={(i, face) => {
        keep(withFace(roster, i, face));
      }}
      onDecide={async (who, { id, cards }, picked) => {
        keep(decideFinds(roster, who, cards, picked));
        // 書き足せなくても、カードはデッキに入っているので、知らせない
        await noteKept(id, cards, picked).catch(() => undefined);
      }}
      onRemove={(i) => {
        const { name, id } = roster.list[i] ?? {};
        const sure = window.confirm(
          `${String(name)}を名簿から外しますか？ 冒険者証と、冒険の記憶も無くなります。`,
        );
        if (sure) {
          const next = removeAt(roster, i);
          keep(next);
          // 消せなくても、だれの記憶としても出てこないので、知らせない
          if (id) void forget(id).catch(() => undefined);
          // 下の「名簿から外す」を続けて押して、次の人まで外さないように、上へ戻す
          window.scrollTo(0, 0);
          if (next.list.length === 0) goInn('top');
        }
        return sure;
      }}
    />
  );
}
