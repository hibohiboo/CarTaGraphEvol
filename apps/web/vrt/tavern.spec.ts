import { expect, test, type Page } from '@playwright/test';
import {
  shot,
  card,
  put,
  goInn,
  licenseHead,
  stripOf,
  PARTY,
  openInnLicense,
  openLicense,
  SWITCH,
  mioIn,
  BACK,
  putPlace,
  start,
  facts,
  inParty,
  makeCharacter,
  BARN,
  WOLVES,
  PUT_BACK,
  ACCEPT,
  registerMio,
} from './steps.ts';

const ledgerHead = (page: Page) => page.getByRole('heading', { name: '宿帳' });

test('シナリオ選びと冒険者証', async ({ page }) => {
  await makeCharacter(page);
  await putPlace(page, '酒場を出る');
  await shot(page, 'door-gm.png');
  await card(page, '冒険者の酒場').click();
  await shot(page, 'home.png');
  await expect(stripOf(page)).toHaveCount(0);
  await openInnLicense(page, 'リオ');
  await shot(page, 'home-license.png');
  // 顔は冒険者証で変えられ、カードの顔も変わる。使っている絵は、いちばん下の「利用素材」に出る（#193）
  const face = page.locator('.license-head .portrait img');
  const before = await face.getAttribute('src');
  await page.getByText('顔を変える').click();
  await page.locator('.face-picker').getByText('女').click();
  await expect(face).not.toHaveAttribute('src', before ?? '');
  // 利用素材を開くと、下に張り付く手札が1px揺れて撮り比べられないので、開く前に撮る
  await shot(page, 'home-license-face.png');
  await page.locator('.license').getByText('利用素材').click();
  await expect(page.locator('.license .credit-list')).toContainText('少女の影絵');
  await putPlace(page, BACK);
  // 顔ぶれは、冒険者証から戻っても開いたまま。もう一度押すと閉じる
  await shot(page, 'home-party.png');
  await putPlace(page, PARTY);
  await expect(stripOf(page)).toHaveCount(0);
  await putPlace(page, '掲示板');
  await shot(page, 'home-board.png');
  await card(page, BARN).click();
  await expect(page.getByRole('dialog', { name: BARN })).toBeVisible();
  await shot(page, 'home-poster.png');
  await expect(page.locator('.poster-kind')).toHaveText('討伐');
  await expect(facts(page)).toHaveText('人数：1人戦闘：なし長さ：短め（5シーン）');
  // 開いている間は、後ろのページがスクロールしない（#187）
  await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
  await page.getByText('利用素材').click();
  await expect(page.locator('.credit-list')).toContainText('剣');
  await shot(page, 'home-poster-credits.png');
  // 受けられない依頼も、いちばん上から読める（ボタンの位置までスクロールして開かない。#185）
  await page.getByRole('button', { name: PUT_BACK }).click();
  await page.getByRole('button', { name: /すべての貼り紙を見る/ }).click();
  await card(page, '古井戸の調査').click();
  await expect(page.getByRole('heading', { name: '古井戸の調査' })).toBeFocused();
  expect(await page.locator('.poster-body').evaluate((e) => e.scrollTop)).toBe(0);
  await page.getByRole('button', { name: PUT_BACK }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
  await putPlace(page, BACK);
  await expect(page.getByRole('heading', { name: '冒険者の酒場' })).toBeVisible();
});

test('冒険者の名簿', async ({ page }) => {
  await makeCharacter(page);
  await registerMio(page);
  // 二人目は、空きがあるのでパーティーに入る（宿帳に戻る）。1人用の依頼は受けられなくなる（#147・#183）
  await expect(inParty(page)).toHaveCount(2);
  await shot(page, 'home-roster.png');
  // 登録を終えたあとの「戻る」は、1回で宿帳の前（酒場のトップ）へ
  await page.goBack();
  await expect(page.getByRole('heading', { name: '冒険者の酒場' })).toBeVisible();
  const accept = page.getByRole('button', { name: ACCEPT });
  await goInn(page, 'board');
  await expect(card(page, BARN)).toHaveCount(0);
  await page.getByRole('button', { name: /すべての貼り紙を見る/ }).click();
  await shot(page, 'home-board-all.png');
  await expect(card(page, BARN).locator('.card-note')).toHaveText('1人用');
  // 準備中の依頼には、人数などの行を出さない（#187）
  await card(page, '古井戸の調査').click();
  await expect(page.locator('.poster-kind')).toContainText('調査×怪談');
  await expect(facts(page)).toHaveCount(0);
  await page.getByRole('button', { name: PUT_BACK }).click();
  await card(page, BARN).click();
  await expect(accept).toBeDisabled();
  await page.getByText('人数が合わない？').click();
  await expect(page.getByText('宿帳で人数を合わせると受けられる')).toBeVisible();
  await shot(page, 'home-poster-unfit.png');
  await page.getByRole('button', { name: PUT_BACK }).click();
  await goInn(page, 'inn');
  await openInnLicense(page, 'ミオ');
  await expect(licenseHead(page)).toContainText('ミオ');
  await putPlace(page, BACK);
  await putPlace(page, '掲示板');
  await putPlace(page, BACK);
  await expect(stripOf(page)).toHaveCount(0);
  await goInn(page, 'board');
  await goInn(page, 'license');
  await mioIn(page, SWITCH).click();
  await shot(page, 'home-license-party.png');
  await expect(page.getByRole('button', { name: 'ミオを名簿から外す' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: '掲示板' })).toBeVisible();
  await goInn(page, 'ledger');
  await putPlace(page, '新しく登録');
  await expect(page.getByRole('heading', { name: '冒険者の登録' })).toBeVisible();
  await page.goBack();
  await expect(ledgerHead(page)).toBeVisible();
  // 名簿から外すのを取りやめたら、見ている人は替わらない
  await goInn(page, 'license');
  await mioIn(page, SWITCH).click();
  await page.getByRole('button', { name: 'ミオを名簿から外す' }).click();
  await expect(licenseHead(page)).toContainText('ミオ');
  await goInn(page, 'ledger');
  await mioIn(page, '.roster').click();
  await page.reload();
  await expect(inParty(page)).toContainText('リオ');
  await goInn(page, 'board');
  await card(page, BARN).click();
  await expect(accept).toBeEnabled();
});

test('見本帳', async ({ page }) => {
  await page.goto('./#/catalog');
  await shot(page, 'catalog.png');
});

test('冒険者証で装備を付け替える', async ({ page }) => {
  await makeCharacter(page);
  await start(page, WOLVES);
  await put(page, '引き受ける');
  await openLicense(page, 'リオ');
  await page.locator('.gear-item', { hasText: '戦斧' }).getByRole('button').click();
  await page.locator('.gear-item', { hasText: '木の盾' }).getByRole('button').click();
  await shot(page, 'gear-license.png');
});
