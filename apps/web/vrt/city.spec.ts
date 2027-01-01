import { expect, test, type Page } from '@playwright/test';
import {
  ACCEPT,
  card,
  fightOn,
  GO_DESK,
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

const awayOf = (page: Page) => page.locator('.party-bar .is-away');
const CELLAR = '鐘の下亭の地下室';

test('ベルハイムの四人で、試しの話を遊ぶ（#412）', async ({ page }) => {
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
  await readThrough(page);
  await put(page, '引き受ける');
  // 冒険者証で変えた顔が、台詞にも出る
  const turn = page.locator('.talk-turn.is-ours').filter({ hasText: '一人ずつしか降りられない' });
  await expect(turn.locator('img').first()).toHaveAttribute('src', face ?? '');
  await put(page, '二手に分かれる');
  // 二手に分かれる（#419）
  await card(page, 'セナ').click();
  await card(page, 'ニコ').click();
  await shotView(page, 'city-split.png');
  await page.getByRole('button', { name: 'この組で分かれる' }).click();
  await readThrough(page);
  await expect(page.locator('.talk')).not.toContainText('金具が、だいぶ傷んでいる');
  await expect(card(page, 'ふたごと持ち上げる')).toHaveCount(0);
  await expect(card(page, '主人のランプ')).toHaveCount(0);
  await expect(awayOf(page)).toHaveText(['ガレス階段', 'イリス階段']);
  await shotView(page, 'city-yard.png');
  await put(page, '錠前を外す');
  await expect(awayOf(page)).toHaveText(['セナ裏庭', 'ニコ裏庭']);
  await put(page, '主人のランプ');
  await put(page, 'ふたの開く音を待つ');
  await expect(awayOf(page)).toHaveCount(0);
  await shotView(page, 'city-cellar.png');
  await put(page, '正面から行く');
  await shotView(page, 'city-battle.png');
  await setGm(page, true);
  await fightOn(page, 0.99, '.end');
  // 経験点が入り、レベルが上がる。剣士は、その場で技を選ぶ（#416）
  await expect(page.locator('.end')).toContainText('全員が、経験点を3もらった');
  await expect(page.locator('.growth')).toHaveCount(4);
  await shot(page, 'city-growth.png');
  await card(page, '渾身の一撃').click();
  const learn = page.getByRole('button', { name: 'この技を覚える' });
  await learn.first().click();
  await card(page, '灯り').click();
  await learn.click();
  await expect(learn).toHaveCount(0);
  await page.getByRole('button', { name: 'シナリオ選びへ' }).click();
  await card(page, 'セナ').click();
  await expect(page.locator('.license')).toContainText('渾身の一撃');
});

test('ベルハイムには、GM モードでなくても入れる。酒場には入れない（#425）', async ({ page }) => {
  await page.goto('./#/');
  await expect(card(page, '酒場')).toHaveCount(0);
  await card(page, '試作中').click();
  await expect(stripOf(page).getByRole('button')).toHaveCount(4);
  await expect(card(page, 'はじめから')).toHaveCount(0);
  await page.goto('./#/inn');
  await expect(card(page, GO_DESK)).toBeVisible();
});

test('納屋裏で遊んでいるあいだに、ベルハイムまで「戻る」を押しても、遊びは消えない（#412）', async ({
  page,
}) => {
  await page.goto('./#/bell');
  await putPlace(page, '街を出る');
  await card(page, HOME).click();
  await greet(page, 'リオ');
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(/#\/bell$/);
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible();
});

test('閉門の鐘を、二手に分かれて、結末まで遊ぶ（#432）', async ({ page }) => {
  await page.goto('./#/bell');
  await setGm(page, true);
  await card(page, '閉門の鐘').click();
  await page.getByRole('button', { name: ACCEPT }).click();
  await readThrough(page);
  await put(page, '引き受ける');
  await shotView(page, 'city-manor.png');
  await put(page, '会うまで帰らない、と言う');
  await card(page, 'セナ').click();
  await card(page, 'イリス').click();
  await page.getByRole('button', { name: 'この組で分かれる' }).click();
  await readThrough(page);
  // 薬の包みは、屋敷に残った組が持つ
  await expect(card(page, '薬の包み')).toHaveCount(1);
  await expect(card(page, '鍵を開ける')).toHaveCount(0);
  await put(page, '名のって、リタのことをたずねる');
  await expect(card(page, '薬の包み')).toHaveCount(0);
  await put(page, '顔なじみに聞く');
  await put(page, '井戸の字を読む');
  await expect(card(page, '名のって、落ち着かせる')).toHaveCount(0);
  await put(page, '薬を届けに来た、と言う');
  await expect(awayOf(page)).toHaveCount(0);
  await shotView(page, 'city-canal.png');
  await page.evaluate(() => {
    Math.random = () => 0.99;
  });
  await put(page, 'ランプを置く');
  await fightOn(page, 0.99, 'text=話してみよう、とリタに言う');
  await put(page, '話してみよう、とリタに言う');
  await expect(page.locator('.end')).toContainText('全員が、経験点を4もらった');
  await shot(page, 'city-honest.png');
});
