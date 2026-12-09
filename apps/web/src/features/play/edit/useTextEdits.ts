import { useState } from 'react';
import { pathKey, type TextEdit, type TextPath } from '@cartagraph/core/scenario/edit.ts';

/** 文を直す（#29）。直しは、PR にするまでこの画面に持つ */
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
    /** 直した後の文。直していなければ undefined */
    edited: (path: TextPath | undefined) => (path ? edits[pathKey(path)]?.after : undefined),
    /** PR にしたら、直しを空にして直すのをやめる */
    sent: () => {
      setEdits({});
      setEditing(false);
    },
  };
}

/** 文の直しの状態と操作（部品に渡すとき） */
export type TextEdits = ReturnType<typeof useTextEdits>;
