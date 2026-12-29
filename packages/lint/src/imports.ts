import type { Ranged, Visitor } from '@oxlint/plugins';

/** 読み込みと再公開の書き方を、まとめて拾う */
export const onImports = (check: (node: Ranged, source: string) => void): Visitor => ({
  ImportDeclaration(node) {
    check(node, node.source.value);
  },
  ExportNamedDeclaration(node) {
    if (node.source) check(node, node.source.value);
  },
  ExportAllDeclaration(node) {
    check(node, node.source.value);
  },
  ImportExpression(node) {
    if (node.source.type === 'Literal' && typeof node.source.value === 'string') {
      check(node, node.source.value);
    }
  },
});
