import { expect, test } from '@playwright/test';
import {
  ACCEPT,
  card,
  fightOn,
  GO_DESK,
  goBarn,
  greet,
  HOME,
  licenseHead,
  put,
  putPlace,
  readThrough,
  setGm,
  shot,
  shotView,
  stripOf,
} from './steps.ts';

const CELLAR = '鐘の下亭の地下室';

test('ベルハイムの四人で、試しの話を遊ぶ（#412）', async ({ page }) => {
  await goBarn(page);
  await setGm(page, true);
  await page.goto('./#/bell');
  await expect(stripOf(page).getByRole('button')).toHaveCount(4);
  await shot(page, 'city.png');
  await card(page, 'ニコ').click();
  await expect(licenseHead(page)).toContainText('斥候');
  await shot(page, 'city-license.png');
  await page.getByText('顔を変える').click();
  await page.locator('.face-picker').getByText('女').click();
  const face = await page.locator('.license-head .portrait img').getAttribute('src');
  await putPlace(page, '街に戻る');
  await card(page, CELLAR).click();
  await page.getByRole('button', { name: ACCEPT }).click();
  await setGm(page, false);
  await readThrough(page);
  // 冒険者証で変えた顔が、台詞にも出る
  const turn = page.locator('.talk-turn').filter({ hasText: '運ぶ話じゃない' });
  await expect(turn.locator('img').first()).toHaveAttribute('src', face ?? '');
  await put(page, '地下へ降りる');
  await shotView(page, 'city-cellar.png');
  await put(page, '正面から行く');
  await shotView(page, 'city-battle.png');
  await fightOn(page, 0.99, '.end');
});

test('ベルハイムには、GM モードのときだけ入れる（#412）', async ({ page }) => {
  await page.goto('./#/bell');
  await expect(card(page, GO_DESK)).toBeVisible();
  await expect(stripOf(page)).toHaveCount(0);
});

test('納屋裏で遊んでいるあいだに、ベルハイムまで「戻る」を押しても、遊びは消えない（#412）', async ({
  page,
}) => {
  await goBarn(page);
  await setGm(page, true);
  await page.goto('./#/bell');
  await putPlace(page, '街を出る');
  await card(page, HOME).click();
  await greet(page, 'リオ');
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(/#\/bell$/);
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible();
});
