import type { CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { clearsIn } from '@cartagraph/core/scenario/ending.ts';
import { faceArtOf } from '../../../components/face/faces.ts';
import { LicenseSwitch } from '../../../components/license/LicenseSwitch.tsx';
import { childrenIn, type Roster } from '@cartagraph/core/roster/roster.ts';
import { GUILD, type GuildPlace } from '../inn/art.ts';
import { InnHand } from '../inn/InnHand.tsx';
import { LicensePage, type Decide } from '../license/LicensePage.tsx';
import { campaignOf, openTo } from '../open.ts';
import { Postings } from '../Postings.tsx';
import { goInn, type GuildPage, type InnPage } from '../useInnPage.ts';
import '../home.css';

export interface GuildPeople {
  onWho: (i: number) => void;
  onFace: (i: number, face: Face) => void;
  onDecide: Decide;
  /** 取りやめたら false を返す */
  onRemove: (i: number) => boolean;
}

const GO: Record<GuildPlace, InnPage> = {
  guild: 'guild',
  back: 'guild',
  license: 'guild-license',
  join: 'guild-join',
  door: 'door',
};

export function Guild({
  page,
  book,
  roster,
  at,
  scenarios,
  onPlay,
  onWho,
  onFace,
  onDecide,
  onRemove,
}: GuildPeople & {
  page: Exclude<GuildPage, 'guild-join'>;
  book: CharacterBook;
  roster: Roster;
  /** いま遊ぶ子供の、名簿の中の位置 */
  at: number;
  scenarios: Scenario[];
  onPlay: (s: Scenario) => void;
}) {
  const top = page === 'guild';
  const head = top ? GUILD.guild : GUILD.license;
  const places: GuildPlace[] = top ? ['license', 'join', 'door'] : ['back'];
  const children = childrenIn(roster);
  const who = [roster.list[at]?.id ?? ''];
  const campaign = campaignOf(scenarios, who, roster.endings);
  return (
    <section className="home full-page">
      <h1>
        <img src={head.icon} alt="" aria-hidden />
        {head.label}
      </h1>
      {top ? (
        <>
          <LicenseSwitch
            people={children.flatMap((i) => {
              const ch = roster.list[i];
              return ch ? [{ name: ch.name, art: faceArtOf(ch) }] : [];
            })}
            at={children.indexOf(at)}
            onPick={(n) => {
              onWho(children[n] ?? at);
            }}
          />
          {openTo(campaign, who, roster.endings).length === 0 ? (
            <p className="lead">次の依頼は、まだ無い。</p>
          ) : null}
          <Postings scenarios={campaign} who={who} endings={roster.endings} onPlay={onPlay} />
        </>
      ) : (
        <LicensePage
          book={book}
          roster={roster}
          clears={clearsIn(scenarios, roster.endings)}
          scenarios={scenarios}
          rosterIndex={at}
          onFace={onFace}
          onDecide={onDecide}
          onRemove={onRemove}
        />
      )}
      <InnHand
        arts={GUILD}
        places={places}
        low={!top}
        onPut={(place) => {
          goInn(GO[place]);
        }}
      />
    </section>
  );
}
