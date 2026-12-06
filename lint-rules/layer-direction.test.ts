import { RuleTester } from 'oxlint/plugins-dev';
import rule from './layer-direction.ts';

const at = (filename: string, code: string) => ({ filename, code });

new RuleTester().run('layer-direction', rule, {
  valid: [
    at('src/features/play/Play.tsx', "import { CardView } from '../../components/CardView.tsx';"),
    at('src/features/play/Play.tsx', "import { End } from './End.tsx';"),
    at('src/features/play/Play.tsx', "import { useState } from 'react';"),
    at('src/domain/scenario/parse.ts', "import { parseCard } from '../card/parse.ts';"),
    at('src/lib/github.ts', "import { REPO } from '../config.ts';"),
    at('src/app/data.ts', "import book from '../../data/character.json';"),
    at('src/app/Adventure.tsx', "import { Play } from '../features/play/Play.tsx';"),
    at('src/main.tsx', "import { App } from './app/App.tsx';"),
    at('scripts/check.ts', "import x from '../src/app/data.ts';"),
  ],
  invalid: [
    {
      ...at('src/lib/github.ts', "import { CardView } from '../components/CardView.tsx';"),
      errors: [{ messageId: 'upward' }],
    },
    {
      ...at('src/domain/game/play.ts', "export { x } from '../../features/play/Play.tsx';"),
      errors: [{ messageId: 'upward' }],
    },
    {
      ...at('src/features/play/Play.tsx', "import { Home } from '../home/Home.tsx';"),
      errors: [{ messageId: 'crossFeature' }],
    },
    {
      ...at('src/domain/card/character.ts', "import { useState } from 'react';"),
      errors: [{ messageId: 'domainPackage' }],
    },
    { ...at('src/game.ts', 'export const x = 1;'), errors: [{ messageId: 'placement' }] },
    {
      ...at('src/features/Loose.tsx', 'export const x = 1;'),
      errors: [{ messageId: 'placement' }],
    },
  ],
});
