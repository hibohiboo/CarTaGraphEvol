import { SCENE_TYPES, type SceneType } from '@cartagraph/core/board/phase.ts';
import { type Art, own } from '../credit/credit.ts';
import battle from './icons/battle.svg';
import choice from './icons/choice.svg';
import end from './icons/end.svg';
import explore from './icons/explore.svg';
import obstacle from './icons/obstacle.svg';
import talk from './icons/talk.svg';

/** 好みの絵に差し替えるときは、icons/ のファイルを入れ替え（形式を変えるなら import も）、credit を書き直す */
export const SCENE_ARTS: Record<SceneType, Art> = {
  talk: { label: SCENE_TYPES.talk, icon: talk, credit: own('ふきだし2つ') },
  choice: { label: SCENE_TYPES.choice, icon: choice, credit: own('分かれ道') },
  explore: { label: SCENE_TYPES.explore, icon: explore, credit: own('虫めがね') },
  obstacle: { label: SCENE_TYPES.obstacle, icon: obstacle, credit: own('壁') },
  battle: { label: SCENE_TYPES.battle, icon: battle, credit: own('交わる剣') },
  end: { label: SCENE_TYPES.end, icon: end, credit: own('旗') },
};

/**
 * 書いていないシーンには、種別の絵を出す。
 * 付けるときは、icons/ に絵を置いて import し、「シナリオの id/シーンの id」を鍵に書く（例：'barn/yard'）
 */
export const BEAT_ARTS: Partial<Record<string, Art>> = {};

export const sceneArtOf = (
  key: string,
  type: SceneType | undefined,
  arts = BEAT_ARTS,
): Art | undefined => arts[key] ?? (type && SCENE_ARTS[type]);
