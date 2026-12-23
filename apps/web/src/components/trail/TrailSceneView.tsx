import type { Card } from '@cartagraph/core/card/types.ts';
import { endWord, type TrailCard, type TrailScene } from '@cartagraph/core/game/trail.ts';
import { FateLines } from './FateLines.tsx';
import { BattleRounds } from './BattleRounds.tsx';

/** 判定の出目：2d6＋能力値＝合計（目標）成功・失敗 */
function rollText({ roll, card }: TrailCard): string {
  if (!roll) return '';
  const [a, b] = roll.dice;
  const sum = a + b + roll.bonus;
  return `2d6＋${card.kind}：${String(a)}＋${String(b)}＋${String(roll.bonus)}＝${String(sum)}（目標 ${String(roll.target)}）……${roll.ok ? '成功' : '失敗'}`;
}

/** 特徴の札の名前を並べる。無ければ空 */
const names = (cards: Card[] = []): string =>
  cards.length > 0 ? `特徴：${cards.map((c) => `「${c.name}」`).join('')}` : '';

/** デバッグモード（#165）で見せる、結果に書かれた特徴と、札を出した人 */
const featureText = ({ features: f }: TrailCard): string =>
  f ? `${names(f.cards)}（${f.by}）` : '';

/** 閉じたときに見せる、場面のまとめ */
function gist(s: TrailScene): string {
  if (s.battle) return `${String(s.battle.rounds.length)}ラウンド・${endWord(s.battle.end)}`;
  if (s.end) return '結末';
  return s.cards.map((c) => `「${c.card.name}」`).join('');
}

/**
 * 足跡の1場面（#106）。開くと、配られた札・出した札と結果、戦闘ならラウンド、生死判定（#209）ならその結果が見える。
 * デバッグモード（debug、#165）なら、どの札の結果に特徴が書かれていたかも見せる
 */
export function TrailSceneView({ scene: s, debug }: { scene: TrailScene; debug?: boolean }) {
  const empty = s.dealt.length === 0 && s.cards.length === 0 && !s.battle && !s.end;
  return (
    <details className={s.battle ? 'trail-scene trail-battle' : 'trail-scene'}>
      <summary>
        <span className="trail-title">{s.title}</span>
        <span className="trail-gist">{gist(s)}</span>
      </summary>
      {s.dealt.length > 0 ? (
        <p className="trail-dealt">配られた札：{s.dealt.map((c) => `「${c.name}」`).join('')}</p>
      ) : null}
      {s.cards.length > 0 ? (
        <ul className="trail-cards">
          {s.cards.map((c, i) => (
            <li key={`${String(i)}:${c.card.id}`}>
              「{c.card.name}」（{c.card.kind}）
              {[rollText(c), ...c.notes, debug ? featureText(c) : '']
                .filter((t) => t)
                .map((t) => (
                  <span key={t} className="trail-note">
                    {t}
                  </span>
                ))}
            </li>
          ))}
        </ul>
      ) : null}
      {s.battle ? (
        <BattleRounds rounds={s.battle.rounds} features={debug ? names(s.battle.features) : ''} />
      ) : null}
      <FateLines lines={s.fates} />
      {empty ? <p className="trail-none">札は出していない</p> : null}
    </details>
  );
}
