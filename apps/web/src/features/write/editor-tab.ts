import type { Tab } from '../../components/tabs/Tabs.tsx';

export type EditorTab = 'about' | 'gm' | 'flow';

export const EDITOR_TABS: Tab<EditorTab>[] = [
  { id: 'about', label: '依頼の説明' },
  { id: 'gm', label: 'GM向け' },
  { id: 'flow', label: 'シーンの流れ' },
];

const KEY = 'cartagraph.editorTab';

/** どのシナリオでも同じ。シーンを続けて直すときに、毎回押し直さずに済む（#309） */
export const loadEditorTab = (): EditorTab =>
  EDITOR_TABS.find((t) => t.id === localStorage.getItem(KEY))?.id ?? 'about';

export const saveEditorTab = (tab: EditorTab): void => {
  localStorage.setItem(KEY, tab);
};
