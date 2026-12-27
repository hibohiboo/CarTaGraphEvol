import { setOptional } from '@cartagraph/core/scenario/write.ts';
import type { WorldCard, WorldLink } from '@cartagraph/core/world/world.ts';

/** つながりの向き。me から見て */
const WAYS = [
  { id: 'to', name: '→ 相手へ' },
  { id: 'from', name: '← 相手から' },
  { id: 'mutual', name: 'たがいに' },
] as const;
type Way = (typeof WAYS)[number]['id'];

const wayOf = (link: WorldLink, me: string): Way =>
  link.mutual ? 'mutual' : link.from === me ? 'to' : 'from';

/** 向きと相手を入れ直す。ことばと未定の印は、そのまま */
const linkTo = (link: WorldLink, me: string, other: string, way: Way): WorldLink =>
  setOptional(
    { ...link, ...(way === 'from' ? { from: other, to: me } : { from: me, to: other }) },
    'mutual',
    way === 'mutual' || undefined,
  );

/** 1本のつながりを直す欄（#225）：向き・相手・ことば・未定の印。消すときは undefined を渡す */
export function LinkFields({
  me,
  link,
  others,
  onChange,
}: {
  /** 直しているカードの id */
  me: string;
  link: WorldLink;
  others: WorldCard[];
  onChange: (link: WorldLink | undefined) => void;
}) {
  const other = link.from === me ? link.to : link.from;
  const way = wayOf(link, me);
  return (
    <fieldset className="world-link-form">
      <div className="world-link-ends">
        <select
          aria-label="向き"
          value={way}
          onChange={(e) => {
            const next = WAYS.find((w) => w.id === e.target.value);
            if (next) onChange(linkTo(link, me, other, next.id));
          }}
        >
          {WAYS.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
        <select
          aria-label="相手"
          value={other}
          onChange={(e) => {
            onChange(linkTo(link, me, e.target.value, way));
          }}
        >
          {others.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <input
        aria-label="つながりのことば"
        placeholder="友だち、苦手、など"
        value={link.text}
        onChange={(e) => {
          onChange({ ...link, text: e.target.value });
        }}
      />
      <div className="world-link-ends">
        <label className="check">
          <input
            type="checkbox"
            checked={link.seed ?? false}
            onChange={(e) => {
              onChange(setOptional(link, 'seed', e.target.checked || undefined));
            }}
          />
          未定
        </label>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            onChange(undefined);
          }}
        >
          消す
        </button>
      </div>
    </fieldset>
  );
}
