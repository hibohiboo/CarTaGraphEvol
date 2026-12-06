import { expect, test, type Page } from '@playwright/test';

/**
 * 遊ぶ画面を撮って、main の見た目と比べる（#13）。撮る範囲は docs/process.md「見た目の比べ合わせ」。
 * 名前で札を押すので、見た目を変えずに中身を書き直したとき（#9 など）も、同じ手順で撮れる。
 */

/** 縦に長い画面も、下まで撮る */
const shot = (page: Page, name: string) => expect(page).toHaveScreenshot(name, { fullPage: true });

const card = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(name) });

async function makeCharacter(page: Page) {
  await page.goto('./');
  await card(page, '山の村').click();
  await card(page, '手仕事').click();
  await page.getByRole('textbox').fill('リオ');
  await page.getByRole('button', { name: '登録用紙を出す' }).click();
}

test('キャラクター作り', async ({ page }) => {
  await page.goto('./');
  await shot(page, 'create-1-origin.png');
  await card(page, '山の村').click();
  await shot(page, 'create-2-forte.png');
  await card(page, '手仕事').click();
  await page.getByRole('textbox').fill('リオ');
  await shot(page, 'create-3-name.png');
});

test('冒険者証', async ({ page }) => {
  await makeCharacter(page);
  await shot(page, 'home.png');
});

test('冒険者試験を通しで遊ぶ', async ({ page }) => {
  await makeCharacter(page);
  await card(page, '冒険者試験').click();
  await shot(page, 'exam-1-desk.png');
  await card(page, '足跡読み').click();
  await shot(page, 'exam-2-desk-stay.png');
  await card(page, 'よろしくお願いします').click();
  await shot(page, 'exam-3-cart.png');
  await card(page, '縄さばき').click();
  await shot(page, 'exam-4-search.png');
  await card(page, '足跡読み').click();
  await shot(page, 'exam-5-duel.png');
  await card(page, '薪割り').click();
  await shot(page, 'exam-6-pass.png');
});

test('白紙の札を開く', async ({ page }) => {
  await makeCharacter(page);
  await card(page, '冒険者試験').click();
  await page.getByText('手札に無いことをする').click();
  await shot(page, 'blank-card.png');
});

test('見本帳', async ({ page }) => {
  await page.goto('./#/catalog');
  await shot(page, 'catalog.png');
});
