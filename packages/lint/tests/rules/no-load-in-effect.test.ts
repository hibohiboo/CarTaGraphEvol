import { RuleTester } from 'oxlint/plugins-dev';
import rule from '../../src/rules/no-load-in-effect.ts';

// RuleTester は、グローバルの describe・it（vitest の globals）でテストを組み立てる
new RuleTester().run('no-load-in-effect', rule, {
  valid: [
    // 読み込み以外のエフェクトはよい
    "useEffect(() => { addEventListener('hashchange', on); return () => removeEventListener('hashchange', on); }, []);",
    // エフェクトの外の読み込みはよい
    'const send = async () => { await post(); };',
    'const [list] = useState(listProposals); const items = use(list);',
    // エフェクトの片付け（2つ目の引数の配列）は見ない
    'useEffect(() => undefined, [p.then]);',
  ],
  invalid: [
    {
      code: 'useEffect(() => { listProposals().then(setItems); }, []);',
      errors: [{ messageId: 'load' }],
    },
    {
      code: 'useEffect(() => { void (async () => { setItems(await listProposals()); })(); }, []);',
      errors: [{ messageId: 'load' }],
    },
    {
      code: "React.useEffect(() => { fetch('/x'); }, []);",
      errors: [{ messageId: 'load' }],
    },
    {
      code: 'useLayoutEffect(() => { load().catch(show); });',
      errors: [{ messageId: 'load' }],
    },
  ],
});
