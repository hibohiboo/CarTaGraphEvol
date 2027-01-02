import { expect, test, type Page } from '@playwright/test';
import { TOTO, PRESSED, gmOn, CLOSE, shotView, shot } from './steps.ts';

const PEEK = '.world-peek';
const MORE = 'くわしく';
const WORLD_LINK = '.world-link';

/** 名前の終わりまで見る。「トトの父さん」を、トトと取り違えない */
const worldNode = (page: Page, name: string) =>
  page.locator('.world-node', { hasText: new RegExp(`${name}$`) });

const POOL = 'カード';
const CARDS = '.world-pool .card';
const UNUSED = 'まだどのシナリオにも登場しない';
test('世界観カード（#221）', async ({ page }) => {
  // GM モードでなければ、どこにも出ない
  await page.goto('/#/world');
  await expect(page.locator('.world')).toHaveCount(0);
  await expect(page.getByRole('link', { name: '世界観' })).toHaveCount(0);
  await gmOn(page);
  await page.getByRole('link', { name: '世界観' }).click();
  await page.getByRole('button', { name: 'つながり', exact: true }).click();
  await expect(page.locator(WORLD_LINK, { hasText: '友だち' })).toBeVisible();
  await shot(page, 'world-1-graph.png');
  // カードを押すと、そのカードがまん中になり、短い説明が浮かぶ。画面は動かない
  const y = await page.evaluate(() => window.scrollY);
  await worldNode(page, 'ガチョウの母さん').dispatchEvent('click');
  await expect(page.locator(PEEK)).toContainText('庭でひなを育てている');
  await shotView(page, 'world-2-peek.png');
  await page.getByRole('button', { name: MORE }).click();
  const detail = page.locator('.world-detail');
  await detail.getByRole('button', { name: 'ネル' }).click();
  await expect(detail).toContainText('納屋裏の冒険者ギルド（樽の受付・報告・依頼達成）');
  await expect(detail).toContainText('きょうの依頼は「ドラゴン退治」');
  // 台詞で選べる表情を、名前つきで見られる（#396）
  await expect(detail.locator('.world-looks li')).toHaveText([
    '笑顔',
    '驚き',
    'しょんぼり',
    '照れ',
    '怒り',
    '考え中',
    '焦り',
    '寝ぼけ',
    'リボンなし',
    'リボンなしの笑顔',
    'リボンなしの驚き',
    'リボンなしのしょんぼり',
  ]);
  await detail.getByRole('button', { name: TOTO }).click();
  await expect(detail.getByRole('heading')).toHaveText(TOTO);
  // 閉じると、図の見ていた位置のまま、カードも選ばれたまま。もう一度押すと、やめる
  await page.getByRole('button', { name: CLOSE }).click();
  await expect(detail).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(y);
  // 窓の中でたどった先が、図のまん中になる
  await expect(page.locator(WORLD_LINK, { hasText: 'あこがれている' })).toBeVisible();
  await expect(worldNode(page, TOTO)).toHaveAttribute(PRESSED, 'true');
  await worldNode(page, TOTO).click();
  await expect(page.locator(PEEK)).toHaveCount(0);
  // 低い画面で、下に出すとカードを隠すときは、上に出す。× でもやめられる
  await page.setViewportSize({ width: 390, height: 420 });
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await worldNode(page, TOTO).dispatchEvent('click');
  await expect(page.locator(`${PEEK}.high`)).toBeVisible();
  await page.getByRole('button', { name: '選ぶのをやめる' }).click();
  await expect(page.locator(PEEK)).toHaveCount(0);
  await page.getByLabel('まん中に出すカード').selectOption('鍛冶屋');
  await expect(page.locator('.world')).toContainText('つながりは、まだ無い');
  await page.getByLabel('まん中に出すカード').selectOption('ポヨ');
  await expect(page.locator(WORLD_LINK, { hasText: 'ついていく' })).toBeVisible();
});

test('世界観カードを、図の画面から直す（#225）', async ({ page }) => {
  await gmOn(page);
  await page.goto('./#/world');
  await page.getByRole('button', { name: 'つながり', exact: true }).click();
  const node = (name: string) => worldNode(page, name);
  await page.getByRole('button', { name: 'カードを足す' }).click();
  await page.getByLabel('名前').fill('パン焼き小屋');
  await expect(node('パン焼き小屋')).toBeVisible();
  // 続けて足して1本消しても、図には1本だけ残る
  await page.getByRole('button', { name: 'つながりを足す' }).click();
  await page.getByRole('button', { name: 'つながりを足す' }).click();
  const lines = page.locator('.world-graph svg > g');
  const links = await lines.count();
  await page.locator('.world-link-form').first().getByRole('button', { name: '消す' }).click();
  await expect(lines).toHaveCount(links - 1);
  // ことばを書くまでは、PR にできない
  const pr = page.getByRole('button', { name: '直しを PR にする' });
  const edit = page.getByRole('button', { name: 'このカードを直す' });
  await expect(pr).toBeDisabled();
  await page.getByLabel('相手').selectOption('庭');
  await page.getByLabel('つながりのことば').fill('水路でつながる');
  await expect(page.locator(WORLD_LINK, { hasText: '水路でつながる' })).toBeVisible();
  await expect(pr).toBeEnabled();
  await page.getByRole('button', { name: CLOSE }).click();
  // 撮るあいだは画面の高さが変わる。その最中に浮かべる窓が出ると、上に出てしまう（#255）
  await expect(page.locator(PEEK)).toBeVisible();
  await shot(page, 'world-3-changed.png');
  // 読み込み直しても、直しは残る。話に出てくるカードは消せず、足したカードは消せる
  await page.reload();
  await page.getByRole('button', { name: 'つながり', exact: true }).click();
  await page.getByLabel('まん中に出すカード').selectOption('ネル');
  await page.locator('.world-node[aria-pressed=true]').click();
  await page.getByRole('button', { name: MORE }).click();
  await edit.click();
  await expect(page.getByRole('button', { name: 'このカードを消す' })).toBeDisabled();
  await page.getByRole('button', { name: '直し終える' }).click();
  await page.getByRole('button', { name: CLOSE }).click();
  await page.getByLabel('まん中に出すカード').selectOption('パン焼き小屋');
  await node('パン焼き小屋').click();
  await page.getByRole('button', { name: MORE }).click();
  await edit.click();
  page.once('dialog', (d) => {
    expect(d.message()).toContain('つながり1本も');
    void d.accept();
  });
  await page.getByRole('button', { name: 'このカードを消す' }).click();
  await expect(node('パン焼き小屋')).toHaveCount(0);
  await expect(pr).toHaveCount(0);
});

test('世界観カードを、カードプールとして見る（#228）', async ({ page }) => {
  await gmOn(page);
  await page.goto('./#/world');
  const cards = page.locator(CARDS);
  await page.getByRole('button', { name: POOL, exact: true }).click();
  await expect(cards).toHaveCount(58);
  await shot(page, 'world-4-pool.png');
  await page.getByRole('button', { name: 'NPC', exact: true }).click();
  await expect(cards).toHaveCount(19);
  const story = page.getByLabel('シナリオ');
  await story.selectOption('納屋裏の冒険者ギルド');
  await expect(cards.filter({ hasText: 'ネル' })).toContainText('樽の受付・報告・依頼達成');
  await shot(page, 'world-5-story.png');
  await story.selectOption(UNUSED);
  await expect(cards.filter({ hasText: 'ネル' })).toHaveCount(0);
  await story.selectOption('すべてのシナリオ');
  await page.getByRole('button', { name: 'NPC', exact: true }).click();
  // モンスター図鑑（#269）
  await page.getByRole('button', { name: 'モンスター', exact: true }).click();
  await expect(cards).toHaveCount(4);
  await cards.filter({ hasText: 'ポヨ' }).click();
  await expect(page.getByRole('dialog')).toContainText('洞窟のスライムと、同じ生き物');
  await expect(page.getByRole('dialog')).toContainText('見た目：まりのように丸く');
  await shotView(page, 'world-7-monster.png');
  await page.getByRole('dialog').getByRole('button', { name: '庭' }).click();
  // どこの中にあるかをたどって、外へ出たり、中へ入ったりできる
  await page.getByRole('navigation', { name: 'どこの中にあるか' }).getByText('トトの家').click();
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('トトの家');
  await shotView(page, 'world-7-inside.png');
  await page.getByRole('button', { name: CLOSE }).click();
  await page.getByRole('button', { name: 'モンスター', exact: true }).click();
  // 押すと、窓が重なって詳しく見える。閉じると、見ていた位置のまま
  await cards.filter({ hasText: '門で二つに分かれた街' }).scrollIntoViewIfNeeded();
  const at = await page.evaluate(() => window.scrollY);
  // click() は押す前に自分で動かすので、押すことだけを送る
  await cards.filter({ hasText: '先輩の冒険者' }).dispatchEvent('click');
  const modal = page.getByRole('dialog');
  await expect(modal).toContainText('友だち');
  await expect(modal.locator('.world-art')).toBeVisible();
  await modal.getByText('利用素材').click();
  await expect(modal).toContainText('トトの影絵');
  await page.getByRole('button', { name: CLOSE }).click();
  await expect(modal).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(at);
  await page.getByRole('button', { name: 'カードを足す' }).click();
  await modal.getByRole('button', { name: '建物' }).click();
  await expect(modal.getByLabel(/^タグ/)).toHaveValue('建物');
  const want = modal.getByLabel('欲しいもの');
  await expect(want).toHaveCount(0);
  await modal.getByLabel('種類').selectOption('NPC');
  await want.fill('静かな寝床');
  await modal.getByLabel('見た目').fill('白いひげ');
  await modal.getByLabel('癖').fill('ひげをなでる');
  await modal.getByRole('button', { name: '直し終える' }).click();
  await expect(modal).toContainText('欲しいもの：静かな寝床');
  await expect(modal).toContainText('見た目：白いひげ');
  await expect(modal).toContainText('癖：ひげをなでる');
  await shotView(page, 'world-6-want.png');
  await modal.getByRole('button', { name: 'このカードを直す' }).click();
  await want.fill('');
  await modal.getByLabel('見た目').fill('');
  await modal.getByLabel('癖').fill('');
  await modal.getByLabel('種類').selectOption('情報');
  await expect(page.locator('.world-pool .card.info')).toHaveCount(6);
  // 窓の高さは画面に合わせて変わるので、見えているところだけを撮る
  await shotView(page, 'world-6-modal.png');
  await modal.getByRole('button', { name: '直し終える' }).click();
  // 図へ移っても、同じカードが選ばれている
  await modal.getByRole('button', { name: 'つながりを見る' }).click();
  await expect(worldNode(page, '新しいカード')).toHaveAttribute(PRESSED, 'true');
  await expect(worldNode(page, '新しいカード')).toBeInViewport();
  // カードへ戻ると、窓は開かず、前に見ていた位置から始まる
  await page.getByRole('button', { name: POOL, exact: true }).click();
  await expect(modal).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('世界観カードを、村から中へ辿る（#284）', async ({ page }) => {
  await gmOn(page);
  await page.goto('./#/world');
  const cards = page.locator(CARDS);
  const place = page.locator('.world').getByRole('heading', { level: 2 });
  const path = page.getByRole('navigation', { name: 'いまいる所' });
  await expect(place).toHaveText('村');
  await expect(cards).toHaveCount(12);
  await shot(page, 'world-8-village.png');
  await cards.filter({ hasText: 'トトの家' }).click();
  await expect(place).toHaveText('トトの家');
  // 足したカードは、いまいる所に入る
  await page.getByRole('button', { name: 'カードを足す' }).click();
  await page.getByLabel('名前').fill('台所');
  await page.getByRole('button', { name: CLOSE }).click();
  await expect(cards.filter({ hasText: '台所' })).toBeVisible();
  await shot(page, 'world-8-house.png');
  // 中が無いカードは、窓で読む
  await cards.filter({ hasText: '先輩の冒険者' }).click();
  await expect(page.getByRole('dialog')).toContainText('先輩として、たよりにされること');
  await page.getByRole('button', { name: CLOSE }).click();
  // いまいる所を消すと、中にあったカードといっしょに、1つ外へ出る
  await path.getByRole('button', { name: '村' }).click();
  await cards.filter({ hasText: '猟師の家' }).click();
  await page.getByRole('button', { name: MORE }).click();
  await page.getByRole('button', { name: 'このカードを直す' }).click();
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'このカードを消す' }).click();
  await expect(place.first()).toHaveText('村');
  await expect(cards.filter({ hasText: 'ポヨの数を見て' })).toBeVisible();
  await path.getByRole('button', { name: '世界全体' }).click();
  await expect(cards.filter({ hasText: 'ポヨ' })).toBeVisible();
  await shot(page, 'world-8-outside.png');
});

test('世界観を、キャンペーンで絞って読む（#439）', async ({ page }) => {
  await gmOn(page);
  await page.goto('./#/world');
  const place = page.locator('.world').getByRole('heading', { level: 2 }).first();
  const cards = page.locator(CARDS);
  const bell = page.getByRole('button', { name: 'ベルハイム', exact: true });
  await bell.click();
  await expect(place).toHaveText('ベルハイム');
  await expect(cards.filter({ hasText: '建て増しを重ねた家' })).toBeVisible();
  await shot(page, 'world-9-bell.png');
  await page.getByRole('button', { name: POOL, exact: true }).click();
  await expect(cards.filter({ hasText: 'ネル' })).toHaveCount(0);
  await expect(cards.filter({ hasText: 'ベルハイムの水' })).toBeVisible();
  await expect(cards.filter({ hasText: '刻印魔術' })).toBeVisible();
  await expect(page.getByLabel('シナリオ').locator('option')).toHaveText([
    'すべてのシナリオ',
    '鐘の下亭の地下室',
    '閉門の鐘',
    '夜の渡し屋',
    '門を開ける人',
    UNUSED,
  ]);
  // 足したカードは、選んでいるキャンペーンのものになる
  await page.getByRole('button', { name: 'カードを足す' }).click();
  await expect(page.getByLabel('どのキャンペーンの設定か')).toHaveValue('bell');
  await page.getByRole('button', { name: CLOSE }).click();
  // つぎに開いても、同じキャンペーンから
  await page.reload();
  await expect(place).toHaveText('ベルハイム');
  await page.getByRole('button', { name: '村', exact: true }).click();
  await expect(place).toHaveText('村');
  // 村のカードにはつながりが無いので、つながりのあるカードから始める
  await page.getByRole('button', { name: 'つながり', exact: true }).click();
  await expect(page.locator(WORLD_LINK).first()).toBeVisible();
  await page.getByRole('button', { name: '世界に共通', exact: true }).click();
  await page.getByRole('button', { name: '場所', exact: true }).click();
  await expect(place).toHaveText('世界全体');
  await expect(cards).toHaveCount(3);
});
