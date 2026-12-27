import { describe, expect, test } from 'vitest';
import type { World } from '@cartagraph/schema/game/world.ts';
import { loadWorldDraft, saveWorldDraft } from '../../../src/features/world/world-draft.ts';
import { fakeStorage } from '../../lib/fake-storage.ts';

const stored = fakeStorage();
const worldOf = (text: string): World => ({
  cards: [{ id: 'a', kind: 'place', name: 'a', text, tags: [] }],
  links: [],
});

describe('直しかけの世界観カード（#225）', () => {
  test('残した直しを読む。直したところが無くなれば、消す', () => {
    saveWorldDraft(worldOf('前'), worldOf('後'));
    expect(loadWorldDraft(worldOf('前'))).toEqual(worldOf('後'));
    saveWorldDraft(worldOf('前'), worldOf('前'));
    expect(stored.size).toBe(0);
  });
  test('壊れていれば、無かったことにする', () => {
    stored.set('cartagraph.worldDraft', '{');
    expect(loadWorldDraft(worldOf('前'))).toEqual(worldOf('前'));
    stored.set('cartagraph.worldDraft', '{"before":1,"after":2}');
    expect(loadWorldDraft(worldOf('前'))).toEqual(worldOf('前'));
  });
});
