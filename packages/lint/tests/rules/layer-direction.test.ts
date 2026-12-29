import { RuleTester } from 'oxlint/plugins-dev';
import rule from '../../src/rules/layer-direction.ts';

const at = (filename: string, code: string) => ({ filename: `apps/web/src/${filename}`, code });

new RuleTester().run('layer-direction', rule, {
  valid: [
    at('features/play/Play.tsx', "import { CardView } from '../../components/CardView.tsx';"),
    at('features/play/Play.tsx', "import { End } from './End.tsx';"),
    at('features/play/Play.tsx', "import { useState } from 'react';"),
    at(
      'features/play/Play.tsx',
      "import { playCard } from '@cartagraph/core/game/progress/card.ts';",
    ),
    at('lib/github.ts', "import { PROPOSAL_LABEL } from '../config.ts';"),
    at('app/data.ts', "import book from '../../../../data/character.json';"),
    at('app/Adventure.tsx', "import { Play } from '../features/play/Play.tsx';"),
    at('main.tsx', "import { App } from './app/App.tsx';"),
    { filename: 'scripts/check.ts', code: "import x from '../apps/web/src/app/data.ts';" },
    { filename: 'packages/core/src/x.ts', code: 'export const x = 1;' },
  ],
  invalid: [
    {
      ...at('lib/github.ts', "import { CardView } from '../components/CardView.tsx';"),
      errors: [{ messageId: 'upward' }],
    },
    {
      ...at('components/hand.tsx', "export { x } from '../features/play/Play.tsx';"),
      errors: [{ messageId: 'upward' }],
    },
    {
      ...at('features/play/Play.tsx', "import { Home } from '../home/Home.tsx';"),
      errors: [{ messageId: 'crossFeature' }],
    },
    { ...at('game.ts', 'export const x = 1;'), errors: [{ messageId: 'placement' }] },
    { ...at('domain/game.ts', 'export const x = 1;'), errors: [{ messageId: 'placement' }] },
    { ...at('features/Loose.tsx', 'export const x = 1;'), errors: [{ messageId: 'placement' }] },
  ],
});
