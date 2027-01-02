import { atLevel, riseOf, skillsOf } from '@cartagraph/core/card/growth.ts';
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
const grown = party.map((ch) => atLevel(book, ch, 2));
const risen = party.flatMap((was, i) => {
  const now = grown[i];
  const rise = now && riseOf(book, was, now);
  const skills = now && skillsOf(book, now);
  return rise && skills ? [{ rise, fight: skills.fight, choices: skills.choices }] : [];
});
const swapper = grown
  .map((ch) => skillsOf(book, { ...ch, grown: { xp: 0, gifts: ['light'] } }))
  .find((s) => s?.swaps);
const chooser = risen.find((r) => r.choices.length > 0);

/** 経験点とレベル・技能カードの部品（#416） */
export function SkillDemo() {
  return (
    <>
      <h2>経験点と技能カード</h2>
      <Growth xp={3} risen={risen.map((r) => r.rise)} />
      {risen.map((r) => (
        <Rising key={r.rise.who} {...r} onPick={noop} />
      ))}
      <SkillList skills={swapper} onToggle={noop} />
      {swapper ? <SkillCard act={swapper.fight} /> : null}
      {swapper ? <SpareSkills rest={swapper.rest} full={false} onPut={noop} /> : null}
      {chooser ? <SkillPick name={chooser.rise.name} acts={chooser.choices} onPick={noop} /> : null}
    </>
  );
}
