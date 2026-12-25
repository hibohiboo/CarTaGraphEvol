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
}: {
  card: WorldCard;
  world: World;
  scenarios: Scenario[];
  onPick: (id: string) => void;
  onEdit: () => void;
}) {
  const top = useRef<HTMLElement>(null);
  // スマホでは図の下に隠れるので、見える所まで送る
  useEffect(() => {
    top.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);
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
      <button type="button" className="secondary" onClick={onEdit}>
        この札を直す
      </button>
    </section>
  );
}
