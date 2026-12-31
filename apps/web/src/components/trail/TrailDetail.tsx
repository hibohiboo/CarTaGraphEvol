import { abilityOf } from '@cartagraph/core/card/character.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import { bonusText } from '@cartagraph/core/game/footprint/messages.ts';
import type { TrailCard, TrailScene } from '@cartagraph/core/game/footprint/trail.ts';
import { PlayedCard } from './PlayedCard.tsx';
import { FieldLine } from '../field/FieldLine.tsx';
import { FateLines } from './FateLines.tsx';
import { BattleRounds } from './BattleRounds.tsx';

function rollText({ roll }: TrailCard): string {
  if (!roll) return '';
  const [a, b] = roll.dice;
  const sum = a + b + roll.bonus;
  return `2d6＋${abilityOf(roll.kind)}：${String(a)}＋${String(b)}${bonusText(roll)}＝${String(sum)}（目標値 ${String(roll.target)}）……${roll.ok ? '成功' : '失敗'}`;
}

const names = (cards: Card[] = []): string =>
  cards.length > 0 ? `特徴：${cards.map((c) => `「${c.name}」`).join('')}` : '';

const featureText = ({ features: f }: TrailCard): string =>
  f ? `${names(f.cards)}（${f.by}）` : '';

export function TrailDetail({ scene: s, debug }: { scene: TrailScene; debug?: boolean }) {
  const empty = ![s.dealt.length, s.cards.length, s.battle, s.field, s.split].some(Boolean);
  return (
    <>
      <p className="trail-title">{s.title}</p>
      {s.place === undefined ? null : <p className="trail-dealt">場所：{s.place}</p>}
      {s.field ? (
        <ul className="trail-played">
          {s.field.map((f) => (
            <FieldLine key={f.id} field={f} />
          ))}
        </ul>
      ) : null}
      {s.dealt.length > 0 ? (
        <>
          <p className="trail-dealt">配られたカード</p>
          <div className="trail-hand">
            {s.dealt.map((c) => (
              <PlayedCard key={c.id} card={c} />
            ))}
          </div>
        </>
      ) : null}
      {s.cards.length > 0 ? (
        <ul className="trail-played">
          {s.cards.map((c, i) => (
            <li key={`${String(i)}:${c.card.id}`}>
              <PlayedCard card={c.card} roll={c.roll} feature={c.feature} />
              <div>
                {[rollText(c), ...c.notes, debug ? featureText(c) : '']
                  .filter((t) => t)
                  .map((t) => (
                    <span key={t} className="trail-note">
                      {t}
                    </span>
                  ))}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {s.battle ? (
        <BattleRounds rounds={s.battle.rounds} features={debug ? names(s.battle.features) : ''} />
      ) : null}
      <FateLines lines={s.split} />
      <FateLines lines={s.fates} />
      {empty ? <p className="trail-none">カードは出していない</p> : null}
    </>
  );
}
