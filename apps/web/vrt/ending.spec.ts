import { expect, test, type Page } from '@playwright/test';
import {
  shot,
  card,
  put,
  readThrough,
  goBarn,
  goInn,
  licenseHead,
  openLicense,
  putPlace,
  startAsGm,
  start,
  greet,
  inParty,
  makeCharacter,
  ADD,
  SCENT,
  WOLVES,
  PUT_BACK,
  AGAIN,
  TODAY,
  registerMio,
  memories,
  shotFromTop,
  fightOn,
} from './steps.ts';

async function fleeWolves(page: Page) {
  await put(page, '引き受ける');
  await put(page, '足跡を追う');
  await put(page, '逃げる');
}

test('結末まで来た冒険を、冒険者証の「冒険の記憶」で振り返る', async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
  await makeCharacter(page);
  // 途中でやめた冒険は残らない
  page.on('dialog', (d) => void d.accept());
  await start(page, WOLVES);
  await readThrough(page);
  await page.getByText('メニュー').click();
  await page.getByRole('button', { name: /やめる/ }).click();
  await goInn(page, 'license');
  await expect(page.getByText('まだ無い')).toBeVisible();
  await start(page, WOLVES);
  await fleeWolves(page);
  await card(page, SCENT).click();
  await page.getByRole('button', { name: ADD }).click();
  // 残せないときは、黙って捨てずに知らせる
  await page.evaluate(() => {
    const real = Object.getOwnPropertyDescriptor(IDBObjectStore.prototype, 'put') ?? {};
    IDBObjectStore.prototype.put = () => {
      Object.defineProperty(IDBObjectStore.prototype, 'put', real);
      throw new DOMException('', 'QuotaExceededError');
    };
  });
  await page.getByRole('button', { name: AGAIN }).click();
  await readThrough(page);
  await fleeWolves(page);
  await expect(page.getByText(/この冒険は残せなかった/)).toBeVisible();
  await page.clock.setFixedTime('2026-12-25T12:00:00+09:00');
  // 7割を超えていたら、結末と冒険の記憶で知らせる
  await page.evaluate(() => {
    navigator.storage.estimate = () => Promise.resolve({ usage: 70, quota: 100 });
  });
  await page.getByRole('button', { name: AGAIN }).click();
  await readThrough(page);
  await fleeWolves(page);
  await expect(page.getByText(/少なくなってきた/)).toBeVisible();
  await page.getByRole('button', { name: 'シナリオ選びへ' }).click();
  await goInn(page, 'license');
  await expect(page.getByText(/少なくなってきた/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/少なくなってきた/)).toHaveCount(0);
  await expect(memories(page)).toHaveCount(2);
  const first = memories(page).filter({ hasText: 'デッキに加えたカード：「引き際」' });
  await first.locator('summary').first().click();
  await expect(first).toContainText('加えなかったカード：「獣の気配」');
  await expect(first.locator('.trail')).toContainText('窪地の戦い');
  await shotFromTop(page, 'home-license-memory.png');
  // 選んだものだけが消え、デッキに加えたカードは残る
  await page.getByRole('button', { name: '記憶を選んで消す' }).click();
  const last = memories(page).last();
  await last.click();
  await expect(last.getByRole('checkbox')).toBeChecked();
  await shotFromTop(page, 'home-license-memory-pick.png');
  await page.getByRole('button', { name: '選んだ記憶を消す' }).click();
  await expect(memories(page)).toHaveCount(1);
  await expect(first).toHaveCount(0);
  await expect(page.locator('.license')).toContainText('引き際');
  // 先頭の人を名簿から外すと、次の人の記憶に替わる
  await registerMio(page);
  await expect(inParty(page)).toHaveCount(2);
  await goInn(page, 'license');
  await expect(memories(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'リオを名簿から外す' }).click();
  await expect(licenseHead(page)).toContainText('ミオ');
  await expect(page.getByText('まだ無い')).toBeVisible();
});

test('GM モードで試して亡くなっても、名簿に残り、もう一度遊べる', async ({ page }) => {
  await makeCharacter(page);
  await startAsGm(page, WOLVES);
  await put(page, '引き受ける');
  await put(page, '足跡を追う');
  await fightOn(page, 0, '.fate');
  await put(page, '生死の境');
  await put(page, '運命のカード');
  await expect(page.getByRole('heading', { name: '狼の森から' })).toBeVisible();
  await expect(page.getByText('旅の終わり')).toHaveCount(0);
  await expect(page.getByRole('button', { name: AGAIN })).toBeVisible();
  await page.getByRole('button', { name: 'シナリオ選びへ' }).click();
  await goInn(page, 'ledger');
  await expect(inParty(page)).toContainText('リオ');
});

test('命の危険がある依頼で倒れ、生死判定に失敗して「旅の終わり」へ移る', async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
  await makeCharacter(page);
  await goInn(page, 'board');
  await card(page, WOLVES).click();
  await expect(page.getByText('命の危険あり')).toBeVisible();
  await shot(page, 'home-poster-deadly.png');
  await page.getByRole('button', { name: PUT_BACK }).click();
  await start(page, WOLVES);
  await put(page, '引き受ける');
  await put(page, '足跡を追う');
  const fate = page.locator('.fate');
  await fightOn(page, 0, '.fate');
  await expect(fate).toContainText('リオ');
  await shot(page, 'fate-1-roll.png');
  // 判定の最中は、装備を付け替えられない
  await openLicense(page, 'リオ');
  await expect(page.getByRole('button', { name: /袋にしまう/ }).first()).toBeDisabled();
  await putPlace(page, '手札に戻る');
  await put(page, '生死の境');
  await expect(fate).toContainText('届かなかった');
  await shot(page, 'fate-2-retry.png');
  await put(page, '運命のカード');
  // 助かったときのシーンでなく、全滅のシーンへ進む
  await expect(page.getByRole('heading', { name: '狼の森から' })).toBeVisible();
  await expect(page.getByRole('button', { name: AGAIN })).toHaveCount(0);
  await shot(page, 'fate-3-end.png');
  await page.getByRole('button', { name: 'シナリオ選びへ' }).click();
  await goInn(page, 'inn');
  await expect(page.getByRole('heading', { name: '旅の終わり' })).toBeVisible();
  await page.reload();
  await expect(licenseHead(page)).toContainText('リオ');
  await expect(memories(page)).toHaveCount(1);
  await shotFromTop(page, 'fate-4-gone.png');
  await goBarn(page);
  await greet(page, 'ミオ');
  await expect(page.locator('.play')).toBeVisible();
  await goInn(page, 'ledger');
  await page.reload();
  await shot(page, 'fate-5-ledger.png');
  await putPlace(page, '旅の終わり');
  await expect(licenseHead(page)).toContainText('リオ');
});
