import type { Beat } from '@cartagraph/core/scenario/types.ts';
import { WORLD_KIND_IDS, WORLD_KINDS, withCast, type World } from '@cartagraph/core/world/world.ts';
import { artOf } from '../../../components/world/arts.ts';
import './cast.css';

export function CastFields({
  beat,
  world,
  onChange,
}: {
  beat: Beat;
  world: World;
  onChange: (b: Beat) => void;
}) {
  const looks = world.cards.filter((c) => beat.world?.includes(c.id) && (c.look || c.habit));
  return (
    <fieldset className="part cast">
      <legend>登場するもの</legend>
      {WORLD_KIND_IDS.map((kind) => {
        const cards = world.cards.filter((c) => c.kind === kind);
        return cards.length > 0 ? (
          <fieldset key={kind} className="cast-kind">
            <legend className="field-label">{WORLD_KINDS[kind]}</legend>
            {cards.map((c) => {
              const on = beat.world?.includes(c.id) ?? false;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={c.seed ? 'seed' : undefined}
                  aria-pressed={on}
                  onClick={() => {
                    onChange(withCast(world, beat, c.id, !on));
                  }}
                >
                  <img src={artOf(c).icon} alt="" aria-hidden />
                  {c.name}
                </button>
              );
            })}
          </fieldset>
        ) : null;
      })}
      {looks.length > 0 ? (
        <dl className="cast-looks" aria-label="選んだ NPC の見た目と癖">
          {looks.map((c) => (
            <div key={c.id}>
              <dt>{c.name}</dt>
              {c.look ? <dd>見た目：{c.look}</dd> : null}
              {c.habit ? <dd>癖：{c.habit}</dd> : null}
            </div>
          ))}
        </dl>
      ) : null}
    </fieldset>
  );
}
