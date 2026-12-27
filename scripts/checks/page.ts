/**
 * 検査の一覧のページ（#167）。アプリの「ルール」は遊ぶ人へのものなので、開発向けの一覧はここに出す。
 * テストの結果のページ（#95）と同じく、ビルドで apps/web/dist/ の下に書き出す裏側のページ。
 * 中身はシナリオの検査（core の check.ts）と、専用のリントのルール（packages/lint）が正で、ここは読んで並べるだけ
 */
import { bookRules, scenarioRules } from '@cartagraph/core/scenario/check.ts';
import { worldRules } from '@cartagraph/core/world/check.ts';
import { issueUrl } from '@cartagraph/lint/issue.ts';
import { rules as lintRules } from '@cartagraph/lint';

/** 一覧の1行：何を守るかと、きっかけの Issue の番号 */
export interface CheckLine {
  description: string;
  origin: number;
}

/** 見出しと、その下の一覧 */
export interface CheckSection {
  title: string;
  lead: string;
  lines: CheckLine[];
}

const escape = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** リントのルールの meta.docs.url（Issue の URL）から、番号を読む */
const issueOf = (url: string): number => Number(/\/issues\/(\d+)$/.exec(url)?.[1] ?? 0);

/** いまの検査を、見出しごとに並べる */
export function checkSections(): CheckSection[] {
  return [
    {
      title: 'シナリオとカードの検査',
      lead: 'scenarios/ と data/character.json・data/world.json を、次の決まりで検査している（npm run check:scenarios）。',
      lines: [...scenarioRules, ...bookRules, ...worldRules].map((r) => ({
        description: r.description,
        origin: r.origin,
      })),
    },
    {
      title: 'コードの検査',
      lead: 'アプリのコードは oxlint で、次の専用の決まりを検査している（packages/lint）。',
      lines: Object.values(lintRules).map((r) => ({
        description: r.meta.docs.description,
        origin: issueOf(r.meta.docs.url),
      })),
    },
  ];
}

const lineHtml = (l: CheckLine): string =>
  `<li>${escape(l.description)} <a href="${escape(issueUrl(l.origin))}">#${String(l.origin)}</a></li>`;

const sectionHtml = (s: CheckSection): string =>
  [
    `<h2>${escape(s.title)}</h2>`,
    `<p>${escape(s.lead)}</p>`,
    `<ul>${s.lines.map(lineHtml).join('')}</ul>`,
  ].join('\n');

/** ページの HTML。見出しごとの一覧と、きっかけの Issue へのリンク */
export function checksPage(sections: CheckSection[]): string {
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>検査の一覧</title>
<style>
body { font-family: system-ui, sans-serif; line-height: 1.7; max-width: 46rem; margin: 2rem auto; padding: 0 1rem; }
li { margin-bottom: 0.4rem; }
</style>
</head>
<body>
<h1>検査の一覧</h1>
<p>開発向けのページ。決まりごとに、きっかけの Issue へのリンクを付けている。</p>
${sections.map(sectionHtml).join('\n')}
</body>
</html>
`;
}
