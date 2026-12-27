import { afterEach, describe, expect, test, vi } from 'vitest';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { isObject } from '@cartagraph/core/shape.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { scenario } from '@cartagraph/schema/tests/fixtures.ts';
import { openScenarioPr } from '../../src/lib/github.ts';

const base = parseScenario(scenario());
const of = (more: Partial<Scenario>): Scenario => ({ ...base, id: 's', ...more });
const bytes = (text: string) =>
  btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join(''));

/** main にあるシナリオを渡すと、コミットされた中身が入る配列を返す */
function mainWith(...scenarios: Scenario[]): { url: string; body: string }[] {
  const commits: { url: string; body: string }[] = [];
  vi.stubGlobal('fetch', (url: string, init: { method?: string; body?: string } = {}) => {
    if (init.method === 'PUT') commits.push({ url, body: init.body ?? '' });
    if (init.method !== undefined && init.method !== 'GET') {
      return Promise.resolve(Response.json({ number: 1, html_url: 'https://example.com/1' }));
    }
    if (url.includes('/git/ref/')) return Promise.resolve(Response.json({ object: { sha: 'm' } }));
    const found = scenarios.find((s) => url.includes(`/${s.id}.json`));
    return Promise.resolve(
      found
        ? Response.json({ content: bytes(JSON.stringify(found)), sha: `sha-${found.id}` })
        : new Response('{}', { status: 404 }),
    );
  });
  return commits;
}

const contentOf = (body: string): Scenario => {
  const data: unknown = JSON.parse(body);
  const content = isObject(data) && typeof data['content'] === 'string' ? data['content'] : '';
  return parseScenario(
    JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(content), (c) => c.charCodeAt(0)))),
  );
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('シナリオの PR（#263）', () => {
  const before = of({ title: '前' });
  const after = of({ title: '後' });

  test('main のほかの変更を消さずに、編集した所だけを当てる', async () => {
    const commits = mainWith(of({ title: '前', summary: 'main で変えた' }));
    await openScenarioPr({ before, after, sent: [] }, 't');
    expect(contentOf(commits[0]?.body ?? '')).toMatchObject({
      title: '後',
      summary: 'main で変えた',
    });
  });
  test('同じ所が main で変わっていたら止める。自分が送った内容なら止めない', async () => {
    const commits = mainWith(of({ title: '送った' }));
    await expect(openScenarioPr({ before, after, sent: [] }, 't')).rejects.toThrow('同じ所が');
    await openScenarioPr({ before, after, sent: [of({ title: '送った' })] }, 't');
    expect(contentOf(commits[0]?.body ?? '').title).toBe('後');
  });
  test('コピーは新しいファイルを足し、マージされたあとの書き足しは、そのファイルを直す', async () => {
    const copy = of({ id: 'copy', title: '写し' });
    const first = mainWith(before);
    await openScenarioPr({ before, after: copy, sent: [] }, 't');
    expect(first[0]?.url).toContain('copy.json');
    expect(first[0]?.body).not.toContain('"sha"');
    const second = mainWith(before, copy);
    const later = { ...copy, title: '写しの続き' };
    await expect(openScenarioPr({ before, after: later, sent: [] }, 't')).rejects.toThrow(
      '別の id',
    );
    await openScenarioPr({ before, after: later, sent: [copy] }, 't');
    expect(second[0]?.body).toContain('"sha":"sha-copy"');
    expect(contentOf(second[0]?.body ?? '').title).toBe('写しの続き');
  });
});
