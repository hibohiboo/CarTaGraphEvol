import { RuleTester } from 'oxlint/plugins-dev';
import rule from '../../src/rules/package-boundary.ts';

const at = (filename: string, code: string) => ({ filename, code });

new RuleTester().run('package-boundary', rule, {
  valid: [
    at('apps/web/src/app/App.tsx', "import { book } from '@cartagraph/core/card/types.ts';"),
    at('apps/web/src/features/rules/Rules.tsx', "import { rules } from '@cartagraph/lint';"),
    at('apps/web/src/app/App.tsx', "import { useState } from 'react';"),
    at('apps/web/src/app/data.ts', "import x from '../../../../scenarios/cave.json';"),
    at('packages/lint/src/issue.ts', "import { REPO } from './repo.ts';"),
    at('apps/web/vite.config.ts', "import { REPO } from '@cartagraph/lint/repo.ts';"),
    at('packages/core/tests/x.test.ts', "import { REPO } from '@cartagraph/lint/repo.ts';"),
    at('packages/core/src/game/play.ts', "import { traitOf } from '../card/character.ts';"),
    at('packages/core/tests/report.test.ts', "import { describe } from 'vitest';"),
    at('packages/core/tests/report.test.ts', "import b from '../../../data/character.json';"),
    at(
      'scripts/check-scenarios.ts',
      "import { parseScenario } from '@cartagraph/schema/game/scenario.ts';",
    ),
    at(
      'packages/core/src/card/types.ts',
      "export type { Card } from '@cartagraph/schema/game/card.ts';",
    ),
    at(
      'packages/core/src/game/play.ts',
      "import type { Card } from '@cartagraph/schema/game/card.ts';",
    ),
    at(
      'packages/core/src/game/play.ts',
      "import { type Card } from '@cartagraph/schema/game/card.ts';",
    ),
    at(
      'packages/core/tests/x.test.ts',
      "import { parseScenario } from '@cartagraph/schema/game/scenario.ts';",
    ),
    at(
      'apps/web/src/app/data.ts',
      "import { parseScenario } from '@cartagraph/schema/game/scenario.ts';",
    ),
  ],
  invalid: [
    {
      ...at(
        'packages/core/src/game/play.ts',
        "import { KINDS } from '@cartagraph/schema/game/card.ts';",
      ),
      errors: [{ messageId: 'coreTypeOnly' }],
    },
    {
      ...at(
        'packages/core/src/x.ts',
        "export { parseScenario } from '@cartagraph/schema/game/scenario.ts';",
      ),
      errors: [{ messageId: 'coreTypeOnly' }],
    },
    {
      ...at('packages/core/src/x.ts', "import { z } from 'zod';"),
      errors: [{ messageId: 'corePackage' }],
    },
    {
      ...at(
        'packages/schema/src/game/card.ts',
        "import { x } from '@cartagraph/core/game/play.ts';",
      ),
      errors: [{ messageId: 'upward' }],
    },
    {
      ...at('packages/core/src/game/play.ts', "import { useState } from 'react';"),
      errors: [{ messageId: 'corePackage' }],
    },
    {
      ...at('packages/core/src/game/play.ts', "import { rules } from '@cartagraph/lint';"),
      errors: [{ messageId: 'corePackage' }],
    },
    {
      ...at('packages/lint/src/index.ts', "import { App } from '@cartagraph/web/src/app/App.tsx';"),
      errors: [{ messageId: 'upward' }],
    },
    {
      ...at('packages/lint/src/issue.ts', "import { x } from '@cartagraph/core/game/play.ts';"),
      errors: [{ messageId: 'upward' }],
    },
    {
      ...at('packages/core/src/game/play.ts', "import { REPO } from '@cartagraph/lint/repo.ts';"),
      errors: [{ messageId: 'corePackage' }],
    },
    {
      ...at('scripts/x.ts', "import { App } from '@cartagraph/web/src/app/App.tsx';"),
      errors: [{ messageId: 'upward' }],
    },
    {
      ...at('apps/web/src/app/App.tsx', "import { x } from '../../../../packages/core/src/x.ts';"),
      errors: [{ messageId: 'escape' }],
    },
    {
      ...at('scripts/x.ts', "import { x } from '../packages/core/src/x.ts';"),
      errors: [{ messageId: 'escape' }],
    },
  ],
});
