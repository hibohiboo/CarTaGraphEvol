import { describe, expect, it } from 'vitest';
import { book } from '../../src/app/data.ts';
import { loadRoster, saveRoster } from '../../src/lib/roster-store.ts';
import { fakeStorage } from './fake-storage.ts';

describe('名簿の保存を崩しにいく（12-27 のふりかえり、#132・#220）', () => {
  fakeStorage();
  it('職業が元データから無くなった版で開いて保存しても、育てた冒険者は失われない', () => {
    // 読むときに外した冒険者は、次に保存したときに消える。職業を元データに戻しても、戻らない
    const job = book.jobs[0]?.id ?? '';
    const cards = Object.values(book.features ?? {}).slice(0, 2);
    const rio = {
      id: 'rio',
      name: 'リオ',
      origin: book.origins[0]?.id ?? '',
      job,
      features: cards,
    };
    saveRoster({ list: [rio], party: [0] });
    saveRoster(loadRoster({ ...book, jobs: book.jobs.slice(1) }));
    expect(loadRoster(book).list).toEqual([rio]);
  });
});
