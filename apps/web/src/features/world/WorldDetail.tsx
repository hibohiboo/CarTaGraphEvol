import { useEffect, useRef } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import {
  appearancesOf,
  linksOf,
  type World,
  type WorldCard,
} from '@cartagraph/core/world/world.ts';

const SEED = <span className="world-seed">種</span>;

/** 選んだ世界の札：ひとこと・タグ・つながっている札と、出てくる話と場面 */
export function WorldDetail({
  card,
  world,
  scenarios,
  onPick,
  onEdit,
  onGraph,
  scroll,
}: {
  card: WorldCard;
  world: World;
  scenarios: Scenario[];
  onPick: (id: string) => void;
  onEdit: () => void;
  /** 「つながり」の図へ移る。もう図にいるなら無い */
  onGraph: (() => void) | undefined;
  /** 出したときに、どこまで送るか。無ければ送らない */
  scroll: 'start' | 'nearest' | undefined;
}) {
  const top = useRef<HTMLElement>(null);
  useEffect(() => {
    if (scroll) top.current?.scrollIntoView({ block: scroll, behavior: 'smooth' });
  }, [scroll]);
  const links = linksOf(world, card.id);
  const seen = appearancesOf(scenarios, card.id);
  return (
    <section ref={top} className="world-detail" aria-label={card.name}>
      <h2>
        {card.name}
        {card.seed ? SEED : null}
      </h2>
      <p>{card.text}</p>
      {card.tags.length > 0 ? <p className="world-key">タグ：{card.tags.join('・')}</p> : null}
      <p className="lbl">つながり</p>
      {links.length > 0 ? (
        <ul className="world-links">
          {links.map(({ link, other }) => (
            <li key={world.links.indexOf(link)}>
              <button
                type="button"
                onClick={() => {
                  onPick(other.id);
                }}
              >
                {link.mutual ? '' : link.from === card.id ? '→ ' : '← '}
                {other.name}
              </button>
              <span>
                {link.text}
                {link.seed ? SEED : null}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p>まだ無い</p>
      )}
      <p className="lbl">出てくる話</p>
      {seen.length > 0 ? (
        seen.map((s) => (
          <p key={s.id}>
            {s.title}（{s.beats.join('・')}）
          </p>
        ))
      ) : (
        <p>まだ無い</p>
      )}
      <div className="row">
        <button type="button" className="secondary" onClick={onEdit}>
          この札を直す
        </button>
        {onGraph ? (
          <button type="button" className="secondary" onClick={onGraph}>
            つながりを見る
          </button>
        ) : null}
      </div>
    </section>
  );
}
