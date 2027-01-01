import { expect, test } from '@playwright/test';
import {
  answerHome,
  shot,
  card,
  skip,
  put,
  MESSAGE,
  readThrough,
  goInn,
  DOCK,
  licenseHead,
  partyBar,
  openLicense,
  SWITCH,
  mioIn,
  BACK,
  putPlace,
  startAsGm,
  start,
  facts,
  inParty,
  makeCharacter,
  PICKS,
  ADD,
  TAKEN,
  LOG,
  EDIT_SCENE,
  STOP_EDIT,
  openMenu,
  openStory,
  PUT_BACK,
  AGAIN,
  TODAY,
  registerMio,
  RETITLED,
  gmOn,
  memories,
  firstCard,
  fightOn,
} from './steps.ts';

const ROAD = '旅路ボード';
const DETAIL = '.trail-detail';
const ESCORT = '街道の護衛';

test('冒険者試験を通しで遊ぶ', async ({ page }) => {
  await makeCharacter(page);
  await start(page, '冒険者試験');
  await shot(page, 'exam-1-desk.png');
  await card(page, 'よろしくお願いします').click();
  // 選んだカードは持ち上がるが、「このシーンの行動」「手札」の見出しには重ならない（#170）
  await page.waitForTimeout(400);
  await shot(page, 'exam-1-chosen.png');
  await page.getByRole('button', { name: /を出す$/ }).click();
  // 知らせを読んでいるあいだも並ぶが、押せない（#385）
  await expect(partyBar(page).getByRole('button')).toBeDisabled();
  await shot(page, 'exam-2-message.png');
  // 出したカードは「旅路ボード」に残るので、物語には出さない（#215）
  await expect(page.locator('.play .card')).toHaveCount(0);
  // 「とばす」で閉じられることは、ここで確かめる
  await skip(page);
  await shot(page, 'exam-3-cart.png');
  await openLicense(page, 'リオ');
  await shot(page, 'exam-3-license.png');
  await putPlace(page, '手札に戻る');
  // 選んだカードをもう一度押しても、引っ込まずに出る（#129）
  const rope = page.locator('.slot', { hasText: '縄さばき' }).getByRole('button');
  await rope.click();
  await page.waitForTimeout(400);
  await rope.click();
  await expect(page.locator(MESSAGE)).toBeVisible();
  await readThrough(page);
  await shot(page, 'exam-4-search.png');
  await page.getByRole('button', { name: ROAD }).click();
  await expect(page.locator('.trail-stop')).toHaveCount(3);
  await expect(page.locator('.is-here').getByAltText('いまここ')).toBeVisible();
  await page.locator('.trail-place').first().click();
  await expect(page.locator(DETAIL)).toContainText('よろしくお願いします');
  await shot(page, 'exam-4-road.png');
  // 低い画面でいちばん上まで戻しても、開いた中身は手札にかぶさらない（#215）
  await page.setViewportSize({ width: 390, height: 480 });
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  const covered = await page.evaluate(
    ([detail, dock]) => {
      const hand = document.querySelector(dock)?.getBoundingClientRect();
      const road = document.querySelector(detail)?.getBoundingClientRect();
      if (!hand || !road || road.bottom <= hand.top) return '重なっていない';
      const top = document.elementFromPoint(200, Math.max(hand.top, road.top) + 5);
      return top?.closest(dock) ? '手札が上' : '中身が上';
    },
    [DETAIL, DOCK] as const,
  );
  expect(covered).toBe('手札が上');
  await page.setViewportSize({ width: 390, height: 664 });
  // 旅路ボードからもカードを出せて、応えは物語で読む。読み終えるまで、旅路ボードは押せない
  await card(page, '足跡読み').click();
  await page.getByRole('button', { name: /を出す$/ }).click();
  await expect(page.locator(MESSAGE)).toBeVisible();
  await expect(page.getByRole('button', { name: ROAD })).toBeDisabled();
  await expect(page.getByRole('button', { name: LOG })).toBeDisabled();
  await readThrough(page);
  await shot(page, 'exam-5-duel.png');
  await put(page, '薪割り');
  await shot(page, 'exam-6-pass.png');
});

test('白紙のカードを開く', async ({ page }) => {
  await makeCharacter(page);
  await start(page, '冒険者試験');
  // 白紙のカードは結果を読まずに、書く欄が開く
  await card(page, '手札に無いことをする').click();
  await page.getByRole('button', { name: /を出す$/ }).click();
  await shot(page, 'blank-card.png');
});

test('文を直す', async ({ page }) => {
  await makeCharacter(page);
  await start(page, '冒険者試験');
  await page.getByRole('button', { name: 'メニュー' }).click();
  await shot(page, 'play-menu.png');
  await page.getByRole('button', { name: '文を直す' }).click();
  await shot(page, 'edit-text.png');
});

test('GM モードなら、遊びながらシーンを直す', async ({ page }) => {
  await gmOn(page);
  await makeCharacter(page);
  await goInn(page, 'board');
  await card(page, '冒険者試験').click();
  await expect(facts(page)).toContainText('長さ：短め（5シーン）');
  await page.getByRole('button', { name: PUT_BACK }).click();
  await startAsGm(page, '冒険者試験');
  await openMenu(page, EDIT_SCENE);
  await page.getByLabel('シーン名').fill(RETITLED);
  await shot(page, 'play-scene-edit.png');
  await openMenu(page, STOP_EDIT);
  await expect(page.locator('.play')).toContainText(RETITLED);
});

test('街道の護衛をパーティーで遊び、仲間が酒場に加わる', async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
  // 保存できる量（#205）は環境で変わるので、決めた値にする
  await page.addInitScript(() => {
    navigator.storage.estimate = () => Promise.resolve({ usage: 1.2e6, quota: 10.7e9 });
  });
  await makeCharacter(page);
  await registerMio(page);
  await putPlace(page, BACK);
  await putPlace(page, '酒場を出る');
  await page.getByRole('link', { name: '設定' }).click();
  await page.getByRole('checkbox', { name: 'デバッグモード' }).check();
  await expect(page.getByRole('link', { name: '検査の一覧' })).toBeVisible();
  await shot(page, 'settings-debug.png');
  await page.getByRole('link', { name: '遊ぶ' }).click();
  await start(page, ESCORT);
  await put(page, '護衛を引き受ける');
  await card(page, 'いっしょに行こうと誘う').click();
  await page.getByRole('button', { name: /を出す$/ }).click();
  await expect(page.locator('.flip .is-back')).toContainText('カイ');
  await shot(page, 'escort-1-flip.png');
  // 回転に薄さを混ぜると、裏返る途中で表の字が鏡写しに見える。止まった絵では分からない（#216）
  const turning = await page.locator('.flip').evaluate((el) => {
    const css = [...document.styleSheets].flatMap((s) => [...s.cssRules]);
    const [name] = getComputedStyle(el).animationName.split(', ');
    return css.find((r) => r instanceof CSSKeyframesRule && r.name === name)?.cssText;
  });
  expect(turning).toContain('transform');
  expect(turning).not.toContain('opacity');
  await readThrough(page);
  await expect(page.locator('.field-card')).toHaveCount(0);
  await shot(page, 'escort-1-party-hand.png');
  await openLicense(page, 'リオ');
  await mioIn(page, SWITCH).click();
  await expect(page.locator('.license')).toHaveCount(1);
  await expect(licenseHead(page)).toContainText('ミオ');
  await shot(page, 'escort-1-license.png');
  await putPlace(page, '手札に戻る');
  await expect(partyBar(page).getByRole('button')).toHaveText([/リオHP/, /ミオHP/]);
  await put(page, 'カイに先を行かせる');
  await put(page, '崖の上を見る');
  await put(page, '仕掛けの縄を外す');
  await page.getByRole('button', { name: ROAD }).click();
  await expect(page.locator('.trail .field-card')).toHaveText([
    /カイ/,
    /古い吊り橋/,
    /外した仕掛け/,
  ]);
  await shot(page, 'escort-2-road.png');
  await openStory(page);
  await shot(page, 'escort-2-battle.png');
  // カードを選んでいるあいだは隠れ、戻すとまた出る
  await firstCard(page).click();
  await expect(partyBar(page)).toBeHidden();
  await page.getByRole('button', { name: PUT_BACK }).click();
  await expect(partyBar(page)).toBeVisible();
  await fightOn(page, 0.99, '.end');
  // 勝ちの結末で、いっしょにいたカイが冒険者として酒場に登録される（#147）
  await expect(page.getByText('冒険者として酒場に登録された')).toBeVisible();
  await expect(page.locator(PICKS)).toHaveCount(2);
  await page.getByRole('button', { name: '街道', exact: true }).click();
  await expect(page.locator(DETAIL)).toContainText('特徴：');
  await expect(page.locator(DETAIL)).toBeInViewport({ ratio: 1 });
  await page.locator(PICKS).first().click();
  await page.getByRole('button', { name: ADD }).first().click();
  await expect(page.locator(TAKEN)).toContainText('デッキに入った');
  await shot(page, 'escort-3-joined.png');
  // 依頼が終わる結末なので、もう受けられない（#211）
  await expect(page.locator('.end-gain')).toContainText('隣町');
  await expect(page.locator('.trail-stop').last()).toContainText('結末カード');
  await expect(page.getByRole('button', { name: AGAIN })).toHaveCount(0);
  await page.getByRole('button', { name: 'シナリオ選びへ' }).click();
  await goInn(page, 'ledger');
  await expect(inParty(page)).toHaveCount(3);
  await expect(page.locator('.roster')).toContainText('カイ');
  await shot(page, 'escort-4-roster.png');
  // 行った人の冒険者証に、終えた依頼の結末カードが並ぶ。結末で加わったカイには無い
  await goInn(page, 'license');
  const clears = page.locator('.clears');
  await expect(clears).toContainText('隣町');
  await expect(memories(page)).toHaveCount(1);
  await shot(page, 'home-license-clears.png');
  await page.locator(SWITCH).getByRole('button', { name: /カイ/ }).click();
  await expect(licenseHead(page)).toContainText('カイ');
  await expect(clears).toHaveCount(0);
  // GM モードなら、済んだ依頼も受けられる。もう登録しているカイがまた加わっても、登録されたとは出さない（#209）
  await startAsGm(page, ESCORT);
  await readThrough(page);
  await put(page, '護衛を引き受ける');
  await put(page, 'いっしょに行こうと誘う');
  await put(page, 'カイに先を行かせる');
  await put(page, '駆け抜ける');
  await fightOn(page, 0.99, '.end');
  await expect(page.getByRole('button', { name: AGAIN })).toBeVisible();
  await expect(page.locator('.end-gain')).toHaveCount(0);
  await expect(page.locator('.trail').getByTitle(/^(成功|失敗)$/)).not.toHaveCount(0);
  await expect(page.getByText('冒険者として酒場に登録された')).toHaveCount(0);
  // 結末でカードを選ばずに離れても、冒険者証で選べる（#220）
  await page.getByRole('button', { name: 'シナリオ選びへ' }).click();
  await goInn(page, 'license');
  await page.locator(SWITCH).getByRole('button', { name: /リオ/ }).click();
  await expect(page.locator(PICKS)).toHaveCount(1);
  await page.locator(PICKS).click();
  await page.getByRole('button', { name: 'どれも加えない' }).click();
  await expect(page.locator(PICKS)).toHaveCount(0);
});

test('GitHub の画面で送ったあとは、欄が空になり、書いた文を戻せる（#437）', async ({ page }) => {
  await page.addInitScript(() => {
    window.open = () => null;
  });
  await page.goto('./#/try/barn');
  await answerHome(page);
  await readThrough(page);
  await openMenu(page, '気づき');
  const note = page.getByRole('textbox', { name: '気づいたこと' });
  const back = page.getByRole('button', { name: '書いた文を戻す' });
  await note.fill('1つめの気づき');
  await expect(back).toHaveCount(0);
  await page.getByRole('button', { name: '送る', exact: true }).click();
  await expect(note).toHaveValue('');
  await page.getByRole('region', { name: '気づきを送る' }).getByText('閉じる').click();
  await openMenu(page, '気づき');
  await expect(note).toHaveValue('');
  await back.click();
  await expect(note).toHaveValue('1つめの気づき');
  await page.getByRole('button', { name: '送る', exact: true }).click();
  await note.fill('2つめの気づき');
  await expect(back).toHaveCount(0);
});
