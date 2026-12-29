import { RuleTester } from 'oxlint/plugins-dev';
import rule from '../../src/rules/battle-without-play.ts';

const at = (file: string, code: string) => ({ filename: `packages/core/src/game/${file}`, code });
const stopped = (code: string) => ({
  ...at('battle/turn.ts', code),
  errors: [{ messageId: 'play' }],
});

new RuleTester().run('battle-without-play', rule, {
  valid: [
    at('battle/turn.ts', "import { turnOf } from './battle.ts';"),
    at('battle/turn.ts', "import type { Dice } from '../dice.ts';"),
    at('battle/turn.ts', "import type { Move } from '../../scenario/types.ts';"),
    at('battle/turn.ts', "import { x } from '../playful.ts';"),
    at('progress/act.ts', "import { battleOf } from '../play.ts';"),
    at('progress/act.ts', "import { turnOf } from '../battle/battle.ts';"),
  ],
  invalid: [
    stopped("import { currentBeat } from '../play.ts';"),
    stopped("import type { Play } from '../play.ts';"),
    stopped("import type { Play } from '../play';"),
    stopped("import { settle } from '../progress/arrive.ts';"),
    stopped("import type { Play } from '@cartagraph/core/game/play.ts';"),
    stopped("export type { Play } from '../play.ts';"),
    stopped("export * from '../progress/act.ts';"),
    stopped("const m = import('../play.ts');"),
    stopped("type P = import('../play.ts').Play;"),
  ],
});
