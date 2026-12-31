import bookJson from '../../../../data/character.json';
import campaignsJson from '../../../../data/campaigns.json';
import comingJson from '../../../../data/scenarios.json';
import worldJson from '../../../../data/world.json';
import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { parseCampaigns, type Campaign } from '@cartagraph/schema/game/campaign.ts';
import { parseComing, parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { parseWorld, type World } from '@cartagraph/schema/game/world.ts';
import type { ComingScenario, Scenario } from '@cartagraph/core/scenario/types.ts';

/** JSON を読むのは app だけ。機能（features）には props で渡す */
export const book: CharacterBook = parseCharacterBook(bookJson);

/** シナリオは、ファイルを足すだけで出る。FIRST に無いものは、後ろにファイル名の順で並べる */
const files = import.meta.glob<unknown>('../../../../scenarios/*.json', {
  eager: true,
  import: 'default',
});
/** 新しく始めると、登録からそのままこの話が始まる */
const OPENING = 'barn';
const FIRST = [
  OPENING,
  'rain',
  'howl',
  'guest',
  'last',
  'exam',
  'cave',
  'village',
  'wolves',
  'escort',
];
const all = Object.entries(files).map(([path, json]) =>
  parseScenario(json, path.replace(/^(\.\.\/)+/, '')),
);
export const scenarios: Scenario[] = [
  ...FIRST.flatMap((id) => all.filter((s) => s.id === id)),
  ...all.filter((s) => !FIRST.includes(s.id)),
];

const first = scenarios.find((s) => s.id === OPENING);
if (!first) throw new Error(`1話目のシナリオ "${OPENING}" がありません`);
export const opening: Scenario = first;

export const coming: ComingScenario[] = parseComing(comingJson, 'data/scenarios.json');

export const campaigns: Campaign[] = parseCampaigns(campaignsJson, 'data/campaigns.json');
const CITY = 'bell';
const bell = campaigns.find((c) => c.id === CITY);
if (!bell) throw new Error(`キャンペーン "${CITY}" がありません`);
export const city: Campaign = bell;

export const world: World = parseWorld(worldJson, 'data/world.json');
