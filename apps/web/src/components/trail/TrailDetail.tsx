import type { Card } from '@cartagraph/core/card/types.ts';
import type { TrailCard, TrailScene } from '@cartagraph/core/game/trail.ts';
import { PlayedCard } from './PlayedCard.tsx';
import { FieldLine } from '../field/FieldLine.tsx';
import { FateLines } from './FateLines.tsx';
import { BattleRounds } from './BattleRounds.tsx';

/** 判定の出目：2d6＋能力値＝合計（目標値）成功・失敗 */
function rollText({ roll, card }: TrailCard): string {
  if (!roll) return '';
  const [a, b] = roll.dice;
  const sum = a + b + roll.bonus;
  return `2d6＋${card.kind}：${String(a)}＋${String(b)}＋${String(roll.bonus)}＝${String(sum)}（目標値 ${String(roll.target)}）……${roll.ok ? '成功' : '失敗'}`;
}

/** 特徴のカード名を並べる。無ければ空 */
const names = (cards: Card[] = []): string =>
  cards.length > 0 ? `特徴：${cards.map((c) => `「${c.name}」`).join('')}` : '';

/** デバッグモード（#165）で見せる、結果に書かれた特徴と、カードを出した人 */
const featureText = ({ features: f }: TrailCard): string =>
  f ? `${names(f.cards)}（${f.by}）` : '';

/**
 * 旅路ボードの1つの場所で起きたこと（#106・#213）：配られたカード・出したカードと結果、戦闘ならラウンド、生死判定（#209）ならその結果。
 * デバッグモード（debug、#165）なら、どのカードの結果に特徴が書かれていたかも見せる
 */
export function TrailDetail({ scene: s, debug }: { scene: TrailScene; debug?: boolean }) {
  const empty = s.dealt.length === 0 && s.cards.length === 0 && !s.battle && !s.field;
  return (
    <>
      <p className="trail-title">{s.title}</p>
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
              <PlayedCard card={c.card} roll={c.roll} />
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
      <FateLines lines={s.fates} />
      {empty ? <p className="trail-none">カードは出していない</p> : null}
    </>
  );
}
