import { expect, test } from '@playwright/test';
import {
  ACCEPT,
  card,
  fightOn,
  GO_DESK,
  goBarn,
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
  await putPlace(page, '街に戻る');
  await card(page, CELLAR).click();
  await page.getByRole('button', { name: ACCEPT }).click();
  await setGm(page, false);
  await readThrough(page);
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
