import { checkSections, checksPage } from '../../scripts/checks/page.ts';

describe('検査の一覧のページ（#167）', () => {
  it('シナリオとカードの検査と、コードの検査を、きっかけの Issue へのリンクを付けて並べる', () => {
    const sections = checkSections();
    expect(sections.map((s) => s.title)).toEqual(['シナリオとカードの検査', 'コードの検査']);
    expect(sections.every((s) => s.lines.length > 0 && s.lines.every((l) => l.origin > 0))).toBe(
      true,
    );
    const html = checksPage(sections);
    expect(html).toContain('/issues/161">#161</a>');
  });
  it('説明の文の記号は、HTML として読まれないようにする', () => {
    const html = checksPage([
      { title: 'a<b>', lead: '"x" & y', lines: [{ description: '<script>', origin: 1 }] },
    ]);
    expect(html).toContain('a&lt;b&gt;');
    expect(html).toContain('&quot;x&quot; &amp; y');
    expect(html).not.toContain('<script>');
  });
});
