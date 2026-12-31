import { useEffect, useRef } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import {
  appearancesOf,
  linksOf,
  type World,
  type WorldCard,
} from '@cartagraph/core/world/world.ts';
import { Credits } from '../../../components/credit/Credits.tsx';
import { artOf, looksOf } from '../../../components/world/arts.ts';
import { WorldArt } from '../../../components/world/WorldArt.tsx';
import { WorldLooks } from '../../../components/world/WorldLooks.tsx';
import { LongText } from './LongText.tsx';
import { WorldInside } from './WorldInside.tsx';
import { WorldPath } from './WorldPath.tsx';

const SEED = <span className="world-seed">未定</span>;

export function WorldDetail({
  card,
  world,
  scenarios,
  onPick,
  onEdit,
  onGraph,
}: {
  card: WorldCard;
  world: World;
  scenarios: Scenario[];
  onPick: (id: string) => void;
  onEdit: () => void;
  /** もう図にいるなら無い */
  onGraph: (() => void) | undefined;
}) {
  const top = useRef<HTMLElement>(null);
  // 窓の中で別のカードへ移ったときに、上から読めるようにする
  useEffect(() => {
    top.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, []);
  const links = linksOf(world, card.id);
  const seen = appearancesOf(scenarios, card.id);
  return (
    <section ref={top} className="world-detail" aria-label={card.name}>
      <WorldPath card={card} world={world} onPick={onPick} />
      <h2>
        {card.name}
        {card.seed ? SEED : null}
      </h2>
      <WorldArt card={card} />
      <p>{card.text}</p>
      {card.look ? <p>見た目：{card.look}</p> : null}
      {card.habit ? <p>癖：{card.habit}</p> : null}
      <WorldLooks card={card} />
      <LongText label="くわしく" text={card.more} />
      <LongText label="秘密" text={card.secret} />
      {card.want ? <p>欲しいもの：{card.want}</p> : null}
      {card.tags.length > 0 ? <p className="world-key">タグ：{card.tags.join('・')}</p> : null}
      <WorldInside card={card} world={world} onPick={onPick} />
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
      <p className="lbl">登場シナリオ</p>
      {seen.length > 0 ? (
        seen.map((s) => (
          <div key={s.id}>
            <p>
              {s.title}（{s.beats.join('・')}）
            </p>
            <p className="world-key">{s.summary}</p>
          </div>
        ))
      ) : (
        <p>まだ無い</p>
      )}
      <div className="row">
        <button type="button" className="secondary" onClick={onEdit}>
          このカードを直す
        </button>
        {onGraph ? (
          <button type="button" className="secondary" onClick={onGraph}>
            つながりを見る
          </button>
        ) : null}
      </div>
      <Credits credits={[artOf(card), ...looksOf(card)].map((a) => a.credit)} />
    </section>
  );
}
