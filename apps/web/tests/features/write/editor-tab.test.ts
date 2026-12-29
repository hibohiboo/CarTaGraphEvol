import { describe, expect, test } from 'vitest';
import { loadEditorTab, saveEditorTab } from '../../../src/features/write/editor-tab.ts';
import { fakeStorage } from '../../lib/fake-storage.ts';

describe('シナリオ編集のタブ（#309）', () => {
  const stored = fakeStorage();
  test('初めは依頼の説明で、次からは最後に開いたタブになる', () => {
    expect(loadEditorTab()).toBe('about');
    saveEditorTab('flow');
    expect(loadEditorTab()).toBe('flow');
  });
  test('知らないタブが残っていたら、依頼の説明に戻る', () => {
    saveEditorTab('flow');
    for (const key of stored.keys()) stored.set(key, 'old-tab');
    expect(loadEditorTab()).toBe('about');
  });
});
