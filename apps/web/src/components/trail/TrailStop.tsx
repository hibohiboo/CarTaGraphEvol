import { endWord, type TrailScene } from '@cartagraph/core/game/footprint/trail.ts';
import { EndCardView } from '../card/EndCardView.tsx';
import { FieldCard } from '../field/FieldCard.tsx';
import { PlayedCard } from './PlayedCard.tsx';
import piece from './piece.svg';

export function TrailStop({
  scene: s,
  here,
  open,
  onOpen,
}: {
  scene: TrailScene;
  here: boolean;
  open: boolean;
  onOpen: () => void;
}) {
  if (s.end) return <EndCardView end={s.title} />;
  return (
    <>
      <button
        type="button"
        className={here ? 'trail-place is-here' : 'trail-place'}
        aria-expanded={open}
        onClick={onOpen}
      >
        {here ? <img src={piece} alt="いまここ" /> : null}
        {/* 全角の空白で折れると、次の行が右にずれる */}
        {s.title.replaceAll('　', ' ')}
      </button>
      {(s.field ?? []).map((f) => (
        <div key={f.id} className="trail-card tall">
          <FieldCard face={f.back ?? f.front} back={Boolean(f.back)} />
        </div>
      ))}
      {s.battle ? (
        <span className="trail-battle">
          <span>{s.battle.rounds.length}ラウンド・</span>
          <span>{endWord(s.battle.end)}</span>
        </span>
      ) : null}
      {/* 装備の付け外しは、出したカードではないので、押したときだけ見せる */}
      {s.cards.map((c, i) =>
        c.equip ? null : (
          <PlayedCard
            key={`${String(i)}:${c.card.id}`}
            card={c.card}
            roll={c.roll}
            feature={c.feature}
          />
        ),
      )}
    </>
  );
}
