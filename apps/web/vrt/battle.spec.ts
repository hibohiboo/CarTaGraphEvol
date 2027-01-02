import { expect, test } from '@playwright/test';
import {
  shot,
  card,
  put,
  readThrough,
  openLicense,
  partyBar,
  start,
  makeCharacter,
  ADD,
  SCENT,
  TAKEN,
  LOG,
  openStory,
  WOLVES,
  AGAIN,
  shotView,
  fightWithArts,
} from './steps.ts';

test('洞窟の実地試験の戦闘', async ({ page }) => {
  await makeCharacter(page);
  await start(page, '洞窟の実地試験');
  await put(page, 'ミナと組む');
  await put(page, '繕う');
  await put(page, '洞窟へ向かう');
  await put(page, '正面の通路を行く');
  await put(page, '繕う');
  await put(page, '頭目に斬りかかる');
  // 戦闘ボードと技のカード（#104）。くじのあとは出目が 1 なので、殴っても外れる
  await shot(page, 'cave-1-battle.png');
  await page.locator('.foes button', { hasText: '頭目' }).click();
  await card(page, '殴る').click();
  await page.getByRole('button', { name: /を出す$/ }).click();
  // 窓が出ても、札が画面の中ほどへ動かない（#385）
  await expect(partyBar(page)).toBeHidden();
  await shot(page, 'cave-2-battle-message.png');
});

test('森の狼退治で、仲間に指示する', async ({ page }) => {
  await makeCharacter(page);
  await start(page, WOLVES);
  await put(page, '引き受ける');
  // 戦闘に入るところも、1通ずつ送る（#125）
  await put(page, '足跡を追う');
  await put(page, '殴る');
  await shot(page, 'wolves-1-ally.png');
  await put(page, '狙い撃ち');
  await put(page, 'かばう');
  await shot(page, 'wolves-2-guard.png');
  await put(page, '逃げる');
  await expect(page.locator('.picks')).not.toContainText('踏ん張り');
  await card(page, SCENT).click();
  await shot(page, 'wolves-3-growth.png');
  // 過去ログを見て戻っても、外しかけたカードは外れたまま（#330）
  await page.getByRole('button', { name: LOG }).click();
  await expect(page.locator('.end')).toBeHidden();
  await expect(page.getByRole('button', { name: LOG })).toBeInViewport();
  await openStory(page);
  await page.getByRole('button', { name: ADD }).click();
  await expect(page.locator(TAKEN)).toContainText('デッキに入った');
  // 知らせを読み返しても、選び直せない
  await page.getByText('メニュー').click();
  await page.getByRole('button', { name: '読み返す' }).click();
  await expect(page.locator('.log')).toContainText('戦闘が始まった');
  await shotView(page, 'wolves-3-log.png');
  await openStory(page);
  await expect(page.locator(TAKEN)).toContainText('デッキに入った');
  await expect(page.getByRole('button', { name: ADD })).toHaveCount(0);
  // 「もう一度」遊ぶと、加えたカードを持っている
  await page.getByRole('button', { name: AGAIN }).click();
  await readThrough(page);
  await openLicense(page, 'リオ');
  await expect(page.locator('.license').first()).toContainText('号令');
  await expect(page.locator('.license').first()).toContainText('引き際');
  await expect(page.locator('.license').first()).not.toContainText(SCENT);
});

test('傷や印が変わっても、カードの大きさは変わらない。狙っている敵を押すと、大きいカードが開く（#462）', async ({
  page,
}) => {
  const sizes = () =>
    page
      .locator('.fighter')
      .evaluateAll((all) => [
        ...new Set(all.map((e) => `${String(e.clientWidth)}×${String(e.clientHeight)}`)),
      ]);
  await page.goto('./#/battle');
  await card(page, '大ねずみB・白い背のぬし').click();
  await page.getByRole('button', { name: '戦う' }).click();
  await readThrough(page);
  const first = await sizes();
  await fightWithArts(page, '.coming');
  expect(await sizes()).toEqual(first);
  await shot(page, 'battle-coming.png');
  const lord = page.locator('.fighter', { hasText: 'ぬし' });
  await lord.click();
  await expect(page.locator('.modal')).toHaveCount(0);
  await lord.click();
  await expect(page.locator('.modal')).toContainText('守り1');
  await shot(page, 'battle-detail.png');
});
