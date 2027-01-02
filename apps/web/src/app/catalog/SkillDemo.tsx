import { nextLevelOf, skillsOf, withXp } from '@cartagraph/core/card/growth.ts';
import type { Character } from '@cartagraph/core/card/types.ts';
import { Growth } from '../../components/skill/Growth.tsx';
import { Rising } from '../../components/skill/Rising.tsx';
import { SkillCard } from '../../components/skill/SkillCard.tsx';
import { SkillList } from '../../components/skill/SkillList.tsx';
import { SkillPick } from '../../components/skill/SkillPick.tsx';
import { SpareSkills } from '../../components/skill/SpareSkills.tsx';
import { book, campaigns } from '../data.ts';

const noop = () => undefined;
const party: Character[] = (campaigns[0]?.party ?? []).map((c) => ({
  ...c,
  id: c.name,
  grown: { xp: 0 },
}));
const nexts = party.flatMap((ch) => nextLevelOf(book, withXp(ch, 2)) ?? []);
const swapper = party
  .map((ch) => skillsOf(book, { ...ch, grown: { xp: 0, gifts: ['light'] } }))
  .find((s) => s?.swaps);
const chooser = nexts.find((n) => n.choices.length > 0);

/** 経験点とレベル・技能カードの部品（#416） */
export function SkillDemo() {
  return (
    <>
      <h2>経験点と技能カード</h2>
      <Growth xp={3} ready={party.map((ch) => ch.name)} />
      {nexts.map((n) => (
        <Rising key={n.rise.who} next={n} onRaise={noop} />
      ))}
      <SkillList skills={swapper} onToggle={noop} />
      {swapper ? <SkillCard act={swapper.fight} /> : null}
      {swapper ? <SpareSkills rest={swapper.rest} full={false} onPut={noop} /> : null}
      {chooser ? (
        <SkillPick
          name={chooser.rise.name}
          acts={chooser.choices}
          label="レベル2に上げる"
          onPick={noop}
        />
      ) : null}
    </>
  );
}
