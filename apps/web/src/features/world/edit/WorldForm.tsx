import { useEffect, useRef, useState } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { COMMON, type WorldCampaign } from '@cartagraph/core/world/campaign.ts';
import { tagsFrom, withCard, withLink, withoutCard } from '@cartagraph/core/world/edit.ts';
import {
  appearancesOf,
  homesFor,
  linksOf,
  PLACE_TAGS,
  WORLD_KIND_IDS,
  WORLD_KINDS,
  type World,
  type WorldCard,
} from '@cartagraph/core/world/world.ts';
import { GrowField } from '../../../components/form/GrowField.tsx';
import { Chips } from '../Chips.tsx';
import { CardSelect } from './CardSelect.tsx';
import { LinkFields } from './LinkFields.tsx';

const KIND_TEXTS: { key: 'look' | 'habit' | 'want'; label: string; kinds: WorldCard['kind'][] }[] =
  [
    { key: 'look', label: '見た目', kinds: ['person', 'monster'] },
    { key: 'habit', label: '癖', kinds: ['person'] },
    { key: 'want', label: '欲しいもの', kinds: ['person'] },
  ];
const LONG_TEXTS = [
  { key: 'more', label: 'くわしく' },
  { key: 'secret', label: '秘密（遊ぶ人に見せないこと）' },
] as const;

export function WorldForm({
  card,
  world,
  scenarios,
  campaigns,
  onChange,
  onRemove,
  onClose,
}: {
  card: WorldCard;
  world: World;
  scenarios: Scenario[];
  campaigns: WorldCampaign[];
  onChange: (world: World) => void;
  onRemove: (world: World) => void;
  onClose: () => void;
}) {
  // 区切りを書いている途中で消さないように、タグの欄の文はここに持つ
  const [tags, setTags] = useState(card.tags.join('、'));
  const top = useRef<HTMLElement>(null);
  useEffect(() => {
    top.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, []);
  const set = (part: Partial<WorldCard>) => {
    onChange(withCard(world, { ...card, ...part }));
  };
  const links = linksOf(world, card.id);
  const others = world.cards.filter((c) => c.id !== card.id);
  const [first] = others;
  const used = appearancesOf(scenarios, card.id).length > 0;
  return (
    <section ref={top} className="world-detail world-form" aria-label={`${card.name}を直す`}>
      <label>
        名前
        <input
          value={card.name}
          onChange={(e) => {
            set({ name: e.target.value });
          }}
        />
      </label>
      <label>
        種類
        <select
          value={card.kind}
          onChange={(e) => {
            const kind = WORLD_KIND_IDS.find((k) => k === e.target.value);
            if (kind) set({ kind });
          }}
        >
          {WORLD_KIND_IDS.map((k) => (
            <option key={k} value={k}>
              {WORLD_KINDS[k]}
            </option>
          ))}
        </select>
      </label>
      <CardSelect
        label="どこの中にあるか（NPC なら家）"
        none="決めない"
        items={homesFor(world, card)}
        value={card.in}
        onChange={(home) => {
          set({ in: home });
        }}
      />
      <CardSelect
        label="どのキャンペーンの設定か"
        none="登場した話と、場所から決める"
        items={[COMMON, ...campaigns]}
        value={card.campaign}
        onChange={(campaign) => {
          set({ campaign });
        }}
      />
      <label>
        ひとこと
        <textarea
          value={card.text}
          onChange={(e) => {
            set({ text: e.target.value });
          }}
        />
      </label>
      {LONG_TEXTS.map(({ key, label }) => (
        <label key={key}>
          {label}
          <textarea
            value={card[key] ?? ''}
            onChange={(e) => {
              set({ [key]: e.target.value });
            }}
          />
        </label>
      ))}
      {/* 種類を変えても、書いたものを隠したまま残さない */}
      {KIND_TEXTS.map(({ key, label, kinds }) =>
        kinds.includes(card.kind) || card[key] ? (
          <GrowField
            key={key}
            label={label}
            value={card[key] ?? ''}
            onChange={(text) => {
              set({ [key]: text });
            }}
          />
        ) : null,
      )}
      <label>
        タグ（「、」で区切る）
        <input
          value={tags}
          onChange={(e) => {
            setTags(e.target.value);
            set({ tags: tagsFrom(e.target.value) });
          }}
        />
      </label>
      {card.kind === 'place' ? (
        <Chips
          label="ロケーションのタグ"
          items={PLACE_TAGS.map((t) => ({ id: t, name: t }))}
          chosen={card.tags}
          onChange={(t, on) => {
            const next = on ? [...card.tags, t] : card.tags.filter((x) => x !== t);
            setTags(next.join('、'));
            set({ tags: next });
          }}
        />
      ) : null}
      <label className="check">
        <input
          type="checkbox"
          checked={card.seed ?? false}
          onChange={(e) => {
            set({ seed: e.target.checked });
          }}
        />
        未定
      </label>
      <p className="lbl">つながり</p>
      {links.map(({ link }) => (
        <LinkFields
          key={world.links.indexOf(link)}
          me={card.id}
          link={link}
          others={others}
          onChange={(next) => {
            onChange(withLink(world, link, next));
          }}
        />
      ))}
      {first ? (
        <button
          type="button"
          className="secondary"
          onClick={() => {
            const link = { from: card.id, to: first.id, text: '' };
            onChange({ ...world, links: [...world.links, link] });
          }}
        >
          つながりを足す
        </button>
      ) : null}
      <div className="row">
        <button type="button" onClick={onClose}>
          直し終える
        </button>
        <button
          type="button"
          className="secondary"
          disabled={used}
          onClick={() => {
            const also =
              links.length > 0 ? `\nつながり${String(links.length)}本も、いっしょに消えます。` : '';
            if (window.confirm(`「${card.name}」を消しますか？${also}`)) {
              onRemove(withoutCard(world, card.id));
            }
          }}
        >
          このカードを消す
        </button>
      </div>
      {used ? <p className="world-key">シナリオに登場するカードは消せない</p> : null}
    </section>
  );
}
