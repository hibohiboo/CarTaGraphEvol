import { expect, test, type Page } from '@playwright/test';
import {
  shot,
  card,
  put,
  playHandCard,
  readThrough,
  goInn,
  licenseHead,
  openLicense,
  putPlace,
  GO_DESK,
  answerHome,
  BARN,
  WOLVES,
  PUT_BACK,
  HOME,
  gmOn,
  dockOf,
  goBarn,
  LOG,
  ACCEPT,
} from './steps.ts';

const deckOf = (page: Page) => page.locator('.license .hand').first();

test('キャラクター作り', async ({ page }) => {
  await page.goto('./');
  await shot(page, 'door.png');
  await page.getByText('利用素材').click();
  await expect(page.locator('.credit-list')).toContainText('ジョッキ');
  await expect(page.locator('.tabbar')).toBeVisible();
  await expect(page.getByText('酒場')).toHaveCount(0);
  await card(page, HOME).click();
  await expect(page.locator('.tabbar')).toBeHidden();
  await shot(page, 'create-0-play.png');
  await put(page, GO_DESK);
  await expect(page.getByRole('heading', { name: BARN })).toBeVisible();
  await put(page, '名乗る');
  await expect(page.locator('.status')).toContainText('1〜10文字');
  // 横向きのスマホでも、知らせが手札の裏に隠れない（#380）
  const size = page.viewportSize();
  await page.setViewportSize({ width: 844, height: 390 });
  const bottom = await page.locator('.status').evaluate((e) => e.getBoundingClientRect().bottom);
  const dock = await dockOf(page).evaluate((e) => e.getBoundingClientRect().top);
  expect(bottom).toBeLessThanOrEqual(dock);
  if (size) await page.setViewportSize(size);
  await page.evaluate(() => {
    Math.random = () => 0;
  });
  await page.getByRole('button', { name: 'おまかせ' }).click();
  await expect(page.locator('.status')).toHaveCount(0);
  await shot(page, 'create-1-name.png');
  await put(page, '名乗る');
  // 初めから、説明の文まで読める。「やめる」は手札の端のカードで、押しただけでは戻らない（#319）
  await expect(page.getByText('空を見れば、あしたの天気が分かる。')).toBeInViewport({ ratio: 1 });
  const cut = await page
    .locator('.create-hand .card')
    .evaluateAll(
      (cards) =>
        cards.flatMap((c) =>
          [c, ...c.querySelectorAll('.card-text')].filter(
            (e) => e.scrollHeight > e.clientHeight + 1,
          ),
        ).length,
    );
  expect(cut).toBe(0);
  await shot(page, 'create-3-birth.png');
  await card(page, 'やめる').click();
  await expect(page.getByRole('button', { name: '「やめる」を出す' })).toBeVisible();
  await shot(page, 'create-3-birth-leave.png');
  await page.getByRole('button', { name: PUT_BACK }).click();
  await card(page, '羊飼い育ち').click();
  await expect(page.getByRole('button', { name: /を出す$/ })).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.create-hand .card-tags')).toHaveCount(0);
  await shot(page, 'create-3-birth-picked.png');
  await page.getByRole('button', { name: PUT_BACK }).click();
  await answerHome(page, '羊飼い育ち');
  await page.getByRole('radio', { name: '女' }).check({ force: true });
  await shot(page, 'create-2-face.png');
  await playHandCard(page, 'かいてもらう');
  // そのまま1話目が始まり、選んだ顔と、子供の手札を持っている
  await expect(page.locator('.play')).toContainText('樽の受付');
  await shot(page, 'barn-1-desk.png');
  await openLicense(page, 'リオ');
  await expect(licenseHead(page)).toContainText('農村の子供');
  // はじめに選んだ特徴と、子供の手札3枚（#376）
  await expect(deckOf(page).locator('.card')).toHaveCount(4);
  await expect(deckOf(page).locator('.card').first().locator('.card-tags > span')).toHaveText([
    '獣',
    '丘',
    '見張り',
  ]);
  await shot(page, 'barn-1-license.png');
  // 羊飼い育ちのときだけの行動カード（#270）
  await putPlace(page, '手札に戻る');
  await readThrough(page);
  await put(page, '依頼を受ける');
  await readThrough(page);
  await expect(card(page, '羊にするようになだめる')).toContainText('羊飼い育ち');
  await shot(page, 'barn-1-born.png');
  // 始まりの画面で読んだ文は、続けて始まった冒険の過去ログにだけ載る（#380）
  await page.getByRole('button', { name: LOG }).click();
  const log = page.locator('.log');
  await expect(log).toContainText('受付嬢の役はネル');
  await expect(log).toContainText('「リオさん、ですね。おうちは、どこですか？」');
  await expect(log.getByRole('heading')).toHaveText([
    '冒険者ごっこ',
    '納屋裏の冒険者ギルド',
    '樽の受付',
    /./,
  ]);
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await shot(page, 'create-4-log.png');
  await goBarn(page);
  await page.reload();
  await card(page, BARN).click();
  await page.getByRole('button', { name: ACCEPT }).click();
  await readThrough(page);
  await page.getByRole('button', { name: LOG }).click();
  await expect(log).toContainText('樽');
  await expect(log).not.toContainText('受付嬢の役はネル');
});

test('GM モードの登録', async ({ page }) => {
  await gmOn(page);
  await goInn(page, 'inn');
  // 「おまかせ」では顔もランダムに決まるが、自分で選んだ顔は変えない。選んだ顔で登録される（#193）
  const face = (name: string) => page.getByRole('radio', { name });
  await expect(face('フード')).toBeChecked();
  await page.evaluate(() => {
    Math.random = () => 0;
  });
  await page.getByRole('button', { name: 'おまかせ' }).click();
  await expect(face('男')).toBeChecked();
  await face('女').check({ force: true });
  await page.getByRole('button', { name: 'おまかせ' }).click();
  await expect(face('女')).toBeChecked();
  await playHandCard(page, '登録用紙');
  await openLicense(page, 'リオ');
  await page.getByText('顔を変える').click();
  await expect(face('女')).toBeChecked();
  await goInn(page, 'board');
  for (const title of [BARN, '冒険者試験', '洞窟の実地試験', '村の頼まれごと', WOLVES]) {
    await expect(card(page, title)).toBeVisible();
  }
});
