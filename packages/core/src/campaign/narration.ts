import type { Campaign } from './campaign.ts';
import type { CharacterBook } from '../card/types.ts';
import { SPEECH } from '../scenario/rules/talk-check.ts';
import type { Beat, Outcome } from '../scenario/types.ts';

type Party = Campaign['party'];

interface Told {
  texts: string[];
  /** その文が出るとき、かならずその場にいる人 */
  here: string[];
}

const textsOf = ({ roll, ...o }: Outcome): string[] =>
  [o, ...(roll ? [roll.failure] : [])].flatMap(({ text, flip = [] }) => [
    ...text,
    ...flip.flatMap((f) => [f.name, f.text]),
  ]);

/** そのカードを、生まれか職業で持っている人。だれでも持つカードは、だれが出すか決まらない */
const ownersOf = (id: string, party: Party, { origins, jobs }: CharacterBook): string[] =>
  party
    .filter(({ origin, job }) =>
      [...origins.filter((o) => o.id === origin), ...jobs.filter((j) => j.id === job)].some((x) =>
        x.cards.includes(id),
      ),
    )
    .map((m) => m.name);

const toldIn = (b: Beat, party: Party, book: CharacterBook): Told[] => [
  { texts: [...b.text, ...(b.situation ?? [])], here: [] },
  ...(b.field ?? []).map((f) => ({ texts: [f.name, f.text], here: [] })),
  ...b.sceneCards.map(({ card, when, outcome }) => ({
    texts: [card.name, card.text, ...textsOf(outcome)],
    here: when?.here ?? [],
  })),
  ...Object.entries(b.byCard).map(([id, o]) => {
    const owners = ownersOf(id, party, book);
    return { texts: textsOf(o), here: owners.length === 1 ? owners : [] };
  }),
  ...Object.values(b.byKind).map((o) => ({ texts: textsOf(o), here: [] })),
];

/** 組のシーンの語りのうち、いないかもしれない人の名前がある文（#419） */
export function strayNames(b: Beat, party: Party, book: CharacterBook): string[] {
  if (b.group === undefined) return [];
  return toldIn(b, party, book).flatMap(({ texts, here }) => {
    const others = party.map((m) => m.name).filter((name) => !here.includes(name));
    return texts.filter((t) => !SPEECH.test(t) && others.some((name) => t.includes(name)));
  });
}
