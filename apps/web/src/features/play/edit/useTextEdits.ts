import { useState } from 'react';
import { pathKey, type TextEdit, type TextPath } from '@cartagraph/core/scenario/edit.ts';

/** 直しは、PR にするまでこの画面に持つ */
export function useTextEdits() {
  const [editing, setEditing] = useState(false);
  const [edits, setEdits] = useState<Record<string, TextEdit>>({});

  return {
    editing,
    edits,
    list: Object.values(edits),
    toggle: () => {
      setEditing((e) => !e);
    },
    /** after が undefined なら、直しを取り消す */
    edit: (path: TextPath, before: string, after: string | undefined) => {
      setEdits((all) => {
        const { [pathKey(path)]: _, ...rest } = all;
        return after === undefined ? rest : { ...rest, [pathKey(path)]: { path, before, after } };
      });
    },
    edited: (path: TextPath | undefined) => (path ? edits[pathKey(path)]?.after : undefined),
    sent: () => {
      setEdits({});
      setEditing(false);
    },
  };
}

export type TextEdits = ReturnType<typeof useTextEdits>;
