import { fileURLToPath } from 'node:url';
import { expect, type Page } from '@playwright/test';

export const TOTO = 'トト';
export const PRESSED = 'aria-pressed';

const FULL_PAGE = fileURLToPath(new URL('./full-page.css', import.meta.url));

/** 撮る範囲は docs/process.md「見た目の比べ合わせ」 */
async function capture(page: Page, name: string, fullPage: boolean) {
  await expect(page.getByText('思い出している…')).toHaveCount(0);
  // 動きのある部品は、同じ画面でも1画素に満たないずれが出る。操作は、ふつうの動きのまま確かめる（#355）
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page).toHaveScreenshot(name, {
    fullPage,
    ...(fullPage ? { stylePath: FULL_PAGE } : {}),
  });
  await page.emulateMedia({ reducedMotion: null });
}

const scrollTo = (page: Page, top: number) =>
  page.evaluate((y) => {
    window.scrollTo(0, y);
  }, top);

/** 途中までスクロールしたまま撮ると、下に固定した手札がずれるので、いちばん上から撮り、元の位置へ戻す */
export async function shot(page: Page, name: string) {
  const top = await page.evaluate(() => window.scrollY);
  await scrollTo(page, 0);
  // 依頼書の中身も、押したときに少し送られることがある（#255）
  for (const body of await page.locator('.poster-body').all())
    await body.evaluate((e) => {
      e.scrollTop = 0;
    });
  await capture(page, name, true);
  await scrollTo(page, top);
}

/** ページの全体ではなく、いま見えている分だけを撮る */
export const shotView = (page: Page, name: string) => capture(page, name, false);

export const card = (page: Page, name: string) =>
  page.getByRole('button', { name: new RegExp(name) });

/** ふつうは readThrough で、人と同じく1通ずつ読む（#127） */
export const skip = (page: Page) => page.getByRole('button', { name: 'とばす' }).click();

export async function put(page: Page, name: string) {
  await card(page, name).click();
  await page.getByRole('button', { name: /を出す$/ }).click();
  await readThrough(page);
}

export const MESSAGE = 'button.message';

/**
 * とばすだけだと、戦闘に入るときに窓が1通目へ戻り続ける不具合を見逃す（#125）。
 * 読み終えずに上限まで押したら落とす
 */
export async function readThrough(page: Page) {
  const window = page.locator(MESSAGE);
  for (let i = 0; i < 50; i++) {
    if ((await window.count()) === 0) return;
    await window.click();
  }
  throw new Error('メッセージの窓を読み終えられない');
}

/** 納屋裏の画面。URL の # だけを替える */
export const goBarn = (page: Page, to: '' | '/license' | '/join' = '') =>
  page.goto(`./#/barn${to}`);

export const setGm = (page: Page, on: boolean) =>
  page.evaluate((x) => {
    if (x) localStorage.setItem('cartagraph.gm', 'on');
    else localStorage.removeItem('cartagraph.gm');
  }, on);

/** 酒場には GM モードでだけ入れるので、入れてから移る。画面は、移ったときに描き直される */
export async function goInn(page: Page, to: 'inn' | 'ledger' | 'board' | 'license') {
  if (!page.url().startsWith('http') || page.url().endsWith(`#/${to}`)) await page.goto('./');
  await setGm(page, true);
  await page.goto(`./#/${to}`);
}

export const DOCK = '.hand-dock';

export const dockOf = (page: Page) => page.locator(DOCK);

export const licenseHead = (page: Page) => page.locator('.license-head');

export const stripOf = (page: Page) => page.locator('.party-strip');

export const PARTY = 'パーティー';

export const partyBar = (page: Page) => page.locator('.party-bar');

export async function openLicense(page: Page, name: string) {
  await partyBar(page)
    .getByRole('button', { name: new RegExp(name) })
    .click();
  // 移る前に撮り始めると、読み込みを待てず、途中の画面が写る（#255）
  await expect(licenseHead(page).first()).toBeVisible();
}

export async function openInnLicense(page: Page, name: string) {
  await putPlace(page, PARTY);
  await stripOf(page)
    .getByRole('button', { name: new RegExp(name) })
    .click();
  await expect(licenseHead(page).first()).toBeVisible();
}

export const SWITCH = '.license-switch';

export const mioIn = (page: Page, row: string) =>
  page.locator(row).getByRole('button', { name: /ミオ/ });

export const BACK = '酒場に戻る';

export const putPlace = (page: Page, name: string) =>
  dockOf(page).getByRole('button', { name }).click();

export async function startAsGm(page: Page, title: string) {
  await goInn(page, 'board');
  await card(page, title).click();
  await page.getByRole('button', { name: ACCEPT }).click();
}

/** 依頼を済ませたり、亡くなったりするのは GM モードでないときだけなので、始めたら切る */
export async function start(page: Page, title: string) {
  await startAsGm(page, title);
  await setGm(page, false);
}

export const GO_DESK = '受付へ行く';
const BORN = 'よろず屋育ち';

export async function answerHome(page: Page, birth = BORN) {
  await put(page, birth);
}

export async function greet(page: Page, name: string) {
  await card(page, GO_DESK).click();
  await page.getByRole('textbox').fill(name);
  await card(page, '名乗る').click();
  await answerHome(page);
  await page.getByRole('radio', { name: '女' }).check({ force: true });
  await card(page, 'かいてもらう').click();
}

/**
 * カード名で遊ぶ手順を、いつも同じ手札で撮るため。読み込み中にも Math.random は呼ばれるので、
 * ページを開いてから差しかえる（#60）
 */
const fixLots = (page: Page) =>
  page.evaluate(() => {
    const lots = [0.3, 0.8];
    Math.random = () => lots.shift() ?? 0;
  });

export const facts = (page: Page) => page.locator('.poster-facts');

export const inParty = (page: Page) => page.locator('.roster [aria-pressed="true"]');

export async function makeCharacter(page: Page) {
  await goInn(page, 'inn');
  await page.getByRole('textbox').fill('リオ');
  await fixLots(page);
  await page.getByRole('radio', { name: '男' }).check({ force: true });
  await card(page, '登録用紙').click();
}

export const PICKS = '.picks button.card';
export const ADD = 'デッキに加える';
export const SCENT = '獣の気配';
export const TAKEN = '.found-taken';
export const LOG = '過去ログ';
export const EDIT_SCENE = 'シーンを直す';
export const STOP_EDIT = 'シーンを直すのをやめる';

export async function openMenu(page: Page, item: string) {
  await page.getByRole('button', { name: 'メニュー' }).click();
  await page.getByRole('button', { name: item }).click();
}

export const openStory = (page: Page) => page.getByRole('button', { name: '物語' }).click();

export const BARN = '納屋裏の冒険者ギルド';
export const WOLVES = '森の狼退治';
export const PUT_BACK = '戻す';
export const HOME = '納屋裏';
export const ACCEPT = 'この依頼を受ける';
export const AGAIN = 'もう一度';
export const TODAY = '2026-12-24T12:00:00+09:00';

export async function registerMio(page: Page) {
  await goInn(page, 'ledger');
  await putPlace(page, '新しく登録');
  await page.getByRole('textbox').fill('ミオ');
  await fixLots(page);
  await page.getByRole('radio', { name: '男' }).check({ force: true });
  await card(page, '登録用紙').click();
}

export const RETITLED = 'ギルドの受付（直した）';

export async function gmOn(page: Page) {
  await page.goto('./#/settings');
  await page.getByRole('checkbox', { name: 'GM モード' }).check();
}

export const memories = (page: Page) => page.locator('.memory');

export const firstCard = (page: Page) => dockOf(page).locator('.slot button').first();

async function fightUntil(page: Page, until: string, pick: () => Promise<void>) {
  for (let i = 0; i < 40 && (await page.locator(until).count()) === 0; i++) {
    await pick();
    await page.getByRole('button', { name: /を出す$/ }).click();
    await readThrough(page);
  }
}

export async function fightOn(page: Page, luck: number, until: string) {
  await page.evaluate((n) => {
    Math.random = () => n;
  }, luck);
  await fightUntil(page, until, () => firstCard(page).click());
}

/** 手札の右端の技を使って戦う。「たたかう」だけでは、守りのある敵に勝ちにくい（#447）。さいころの目は、毎回同じ並び */
export async function fightWithArts(page: Page, until: string) {
  await page.evaluate(() => {
    let n = 11;
    Math.random = () => (n = (n * 48271) % 2147483647) / 2147483647;
  });
  await fightUntil(page, until, () => dockOf(page).locator('.slot button').last().click());
}

export const CLOSE = '閉じる';
