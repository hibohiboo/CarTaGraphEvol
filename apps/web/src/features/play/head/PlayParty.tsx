import { pcsOf } from '@cartagraph/core/game/battle/battle.ts';
import { hereOf, placeOfMember } from '@cartagraph/core/game/party/split.ts';
import { playedBeat } from '@cartagraph/core/game/play.ts';
import { maxVitalsOf, type Member } from '@cartagraph/core/game/party/members.ts';
import { usesHp } from '@cartagraph/core/scenario/facts.ts';
import { faceArtOf } from '../../../components/face/faces.ts';
import { PartyBar } from '../../../components/party/PartyBar.tsx';
import type { usePlay } from '../usePlay.ts';

/** マイナスは0と出す。深さは、生死判定で見せる（#209） */
function vitalsOf(m: Member, hp: number): string[] {
  const max = maxVitalsOf(m);
  return [
    `HP ${String(Math.max(hp, 0))}／${String(max.hp)}`,
    ...(max.mp > 0 ? [`MP ${String(m.mp)}／${String(max.mp)}`] : []),
  ];
}

/** 結末では、手札が無いので並べない。冒険者証は、帰ってから見られる。二手に分かれるときは、同じ四人がカードで並ぶ */
export function PlayParty({
  p: { play, board, beat, entering },
  listening,
  writing,
  onWho,
}: {
  p: ReturnType<typeof usePlay>;
  /** 知らせを読んでいるあいだは、そのときの HP を見せるだけにし、冒険者証は開かせない */
  listening: boolean;
  writing: boolean;
  onWho: (at: number) => void;
}) {
  if (writing || ((beat.end || beat.split) && !listening)) return null;
  const hps = board && pcsOf(board).map((f) => f.hp);
  // 応えを読んでいるあいだは、応えのあった組を見せる
  const here = hereOf(play, listening && !entering ? playedBeat(play) : beat);
  const shown = usesHp(play.scenario);
  return (
    <PartyBar
      people={play.party.map((m, i) => ({
        ...(here.includes(i) ? {} : { away: placeOfMember(play, i) ?? '' }),
        name: m.character.name,
        art: faceArtOf(m.character),
        vitals: shown ? vitalsOf(m, hps?.[i] ?? m.hp) : [],
      }))}
      onWho={listening ? undefined : onWho}
    />
  );
}
