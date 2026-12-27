/**
 * ルールの目次（#62）。見出しの文はここが正で、本文の見出しも目次もここから読む。
 * 部（遊ぶ人へ・シナリオを書く人へ）を親に、その下に節を並べる。
 */
export interface Section {
  id: string;
  title: string;
  children?: Section[];
}

export const contents: Section[] = [
  {
    id: 'player',
    title: '遊ぶ人へ',
    children: [
      { id: 'outline', title: 'あらまし' },
      {
        id: 'create',
        title: '冒険者を作る',
        children: [
          { id: 'origins', title: '生まれ' },
          { id: 'jobs', title: '職業' },
        ],
      },
      { id: 'cards', title: 'カード' },
      { id: 'features', title: '特徴' },
      { id: 'play', title: 'シナリオを遊ぶ' },
      { id: 'roll', title: '判定' },
      { id: 'hurt', title: 'ダメージと HP' },
      { id: 'fate', title: '生死判定' },
      { id: 'battle', title: '戦闘' },
      { id: 'blank', title: '白紙のカード' },
    ],
  },
  {
    id: 'writer',
    title: 'シナリオを書く人へ',
    children: [
      { id: 'w-outline', title: 'シナリオのつくり' },
      { id: 'w-story', title: '話の組み立て' },
      { id: 'w-beat', title: 'シーン' },
      { id: 'w-aim', title: 'シーンの目的と終了条件' },
      { id: 'w-scene-cards', title: 'シーンのカードと「見る」カード' },
      { id: 'w-answers', title: 'カードごとの結果' },
      { id: 'w-dealt', title: '仲間・持ち物' },
      { id: 'w-field', title: '場のカード（field・flip）' },
      { id: 'w-world', title: '世界観カード（world）' },
      { id: 'w-when', title: '持っているカードで変わるシーン' },
      { id: 'w-roll', title: '判定とダメージ' },
      { id: 'w-battle', title: '戦闘' },
      { id: 'w-end', title: '結末' },
      { id: 'w-proposal', title: '提案を取り込む' },
    ],
  },
];

const flat = (list: Section[]): Section[] => list.flatMap((s) => [s, ...flat(s.children ?? [])]);

/** 見出しの id から、その文を引く */
export function titleOf(id: string): string {
  const found = flat(contents).find((s) => s.id === id);
  if (!found) throw new Error(`目次に "${id}" がありません`);
  return found.title;
}

/** 本文の見出しの id。ページの hash（#/rules）と混ざらないように前に付ける */
export const anchorOf = (id: string): string => `rules-${id}`;
