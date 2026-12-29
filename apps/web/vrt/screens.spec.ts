import { expect, test, type Page } from '@playwright/test';

const TOTO = 'トト';
const PRESSED = 'aria-pressed';

/** 撮る範囲は docs/process.md「見た目の比べ合わせ」 */

const shot = (page: Page, name: string) => expect(page).toHaveScreenshot(name, { fullPage: true });

const card = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(name) });

/** ふつうは readThrough で、人と同じく1通ずつ読む（#127） */
const skip = (page: Page) => page.getByRole('button', { name: 'とばす' }).click();

async function put(page: Page, name: string) {
  await card(page, name).click();
  await page.getByRole('button', { name: /を出す$/ }).click();
  await readThrough(page);
}

const MESSAGE = 'button.message';

/**
 * とばすだけだと、戦闘に入るときに窓が1通目へ戻り続ける不具合を見逃す（#125）。
 * 読み終えずに上限まで押したら落とす
 */
async function readThrough(page: Page) {
  const window = page.locator(MESSAGE);
  for (let i = 0; i < 50; i++) {
    if ((await window.count()) === 0) return;
    await window.click();
  }
  throw new Error('メッセージの窓を読み終えられない');
}

/** 納屋裏の画面。URL の # だけを替える */
const goBarn = (page: Page, to: '' | '/license' | '/join' = '') => page.goto(`./#/barn${to}`);

const setGm = (page: Page, on: boolean) =>
  page.evaluate((x) => {
    if (x) localStorage.setItem('cartagraph.gm', 'on');
    else localStorage.removeItem('cartagraph.gm');
  }, on);

/** 酒場には GM モードでだけ入れるので、入れてから移る。画面は、移ったときに描き直される */
async function goInn(page: Page, to: 'inn' | 'ledger' | 'board' | 'license') {
  if (!page.url().startsWith('http') || page.url().endsWith(`#/${to}`)) await page.goto('./');
  await setGm(page, true);
  await page.goto(`./#/${to}`);
}

const DOCK = '.hand-dock';

const dockOf = (page: Page) => page.locator(DOCK);

const ledgerHead = (page: Page) => page.getByRole('heading', { name: '宿帳' });

const licenseHead = (page: Page) => page.locator('.license-head');

const stripOf = (page: Page) => page.locator('.party-strip');

const PARTY = 'パーティー';

async function openLicense(page: Page, name: string) {
  await putPlace(page, PARTY);
  await page
    .locator('.party-strip')
    .getByRole('button', { name: new RegExp(name) })
    .click();
}

const SWITCH = '.license-switch';

const mioIn = (page: Page, row: string) => page.locator(row).getByRole('button', { name: /ミオ/ });

const BACK = '酒場に戻る';

const putPlace = (page: Page, name: string) => dockOf(page).getByRole('button', { name }).click();

async function startAsGm(page: Page, title: string) {
  await goInn(page, 'board');
  await card(page, title).click();
  await page.getByRole('button', { name: ACCEPT }).click();
}

/** 依頼を済ませたり、亡くなったりするのは GM モードでないときだけなので、始めたら切る */
async function start(page: Page, title: string) {
  await startAsGm(page, title);
  await setGm(page, false);
}

const GO_DESK = '受付へ行く';

const BORN = 'よろず屋の生まれ';

async function answerHome(page: Page, birth = BORN) {
  await put(page, birth);
}

async function greet(page: Page, name: string) {
  await page.getByRole('button', { name: GO_DESK }).click();
  await page.getByRole('textbox').fill(name);
  await page.getByRole('button', { name: '名乗る' }).click();
  await answerHome(page);
  await page.getByRole('button', { name: 'かいてもらう' }).click();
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

const facts = (page: Page) => page.locator('.poster-facts');

const inParty = (page: Page) => page.locator('.roster [aria-pressed="true"]');

async function makeCharacter(page: Page) {
  await goInn(page, 'inn');
  await page.getByRole('textbox').fill('リオ');
  await fixLots(page);
  await page.getByRole('button', { name: '登録用紙を出す' }).click();
}

const PICKS = '.picks button.card';
const deckOf = (page: Page) => page.locator('.license .hand').first();
const ADD = 'デッキに加える';
const SCENT = '獣の気配';
const TAKEN = '.found-taken';
const ROAD = '旅路ボード';
const LOG = '過去ログ';
const EDIT_SCENE = 'シーンを直す';
const STOP_EDIT = 'シーンを直すのをやめる';
async function openMenu(page: Page, item: string) {
  await page.getByRole('button', { name: 'メニュー' }).click();
  await page.getByRole('button', { name: item }).click();
}
const openStory = (page: Page) => page.getByRole('button', { name: '物語' }).click();
const DETAIL = '.trail-detail';

const BARN = '納屋裏の冒険者ギルド';
const WOLVES = '森の狼退治';
const ESCORT = '街道の護衛';
const PUT_BACK = '戻す';
const HOME = '納屋裏';
const ACCEPT = 'この依頼を受ける';
const AGAIN = 'もう一度';
const TODAY = '2026-12-24T12:00:00+09:00';

async function registerMio(page: Page) {
  await goInn(page, 'ledger');
  await putPlace(page, '新しく登録');
  await expect(page.getByRole('button', { name: 'やめる' })).toBeVisible();
  await page.getByRole('textbox').fill('ミオ');
  await fixLots(page);
  await page.getByRole('button', { name: '登録用紙を出す' }).click();
}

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
  await page.getByRole('button', { name: GO_DESK }).click();
  await expect(page.getByRole('heading', { name: BARN })).toBeVisible();
  await page.getByRole('button', { name: '名乗る' }).click();
  await expect(page.locator('.status')).toContainText('1〜10文字');
  await page.evaluate(() => {
    Math.random = () => 0;
  });
  await page.getByRole('button', { name: 'おまかせ' }).click();
  await expect(page.locator('.status')).toHaveCount(0);
  await shot(page, 'create-1-name.png');
  await page.getByRole('button', { name: '名乗る' }).click();
  // 初めから、説明の文まで読める。「やめる」は手札の端のカードで、押しただけでは戻らない（#319）
  await expect(page.getByText('空を見れば、あしたの天気が分かる。')).toBeInViewport({ ratio: 1 });
  const cut = await page
    .locator('.birth-hand .card')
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
  await card(page, '羊飼いの生まれ').click();
  await expect(page.getByRole('button', { name: /を出す$/ })).toBeInViewport({ ratio: 1 });
  await expect(page.getByText('の判定に')).toHaveCount(0);
  await shot(page, 'create-3-birth-picked.png');
  await page.getByRole('button', { name: PUT_BACK }).click();
  await answerHome(page, '羊飼いの生まれ');
  await page.getByRole('radio', { name: '女' }).check({ force: true });
  await shot(page, 'create-2-face.png');
  await page.getByRole('button', { name: 'かいてもらう' }).click();
  // そのまま1話目が始まり、選んだ顔と、子供の手札を持っている
  await expect(page.locator('.play')).toContainText('樽の受付');
  await shot(page, 'barn-1-desk.png');
  await openLicense(page, 'リオ');
  await expect(licenseHead(page)).toContainText('農村の子供');
  await expect(deckOf(page).locator('.card')).toHaveCount(3);
  await expect(page.locator('.license .birth')).toContainText('獣・丘・見張り');
  await shot(page, 'barn-1-license.png');
  // 羊飼いの生まれのときだけの行動カード（#270）
  await putPlace(page, '手札に戻る');
  await readThrough(page);
  await put(page, '依頼を受ける');
  await readThrough(page);
  await expect(card(page, '羊のようになだめる')).toContainText('羊飼いの生まれ');
  await shot(page, 'barn-1-born.png');
});

test('2話目の山場は、描写を1文ずつ送り、読み終えると状況と手札が出る（#316）', async ({ page }) => {
  await goBarn(page);
  await greet(page, 'リオ');
  await setGm(page, true);
  await page.reload();
  await card(page, '雨あがりのポヨ').click();
  await page.getByRole('button', { name: ACCEPT }).click();
  // 送ると選んでいないシーンは、入るとすぐ手札が出る
  await expect(page.locator(MESSAGE)).toHaveCount(0);
  await expect(dockOf(page)).toBeVisible();
  await put(page, '依頼を受ける');
  await card(page, 'パンの耳').click();
  await page.getByRole('button', { name: /を出す$/ }).click();
  await expect(page.getByRole('heading', { name: 'まおうの台所' })).toBeVisible();
  // 「とばす」は、カードの結果だけを飛ばす
  await skip(page);
  await expect(page.getByRole('heading', { name: 'スライムの王さま' })).toBeVisible();
  await expect(page.locator(MESSAGE)).toContainText('これで終わり');
  await expect(page.locator('.message-count')).toHaveText('1／6');
  await expect(dockOf(page)).toHaveCount(0);
  await page.locator(MESSAGE).click();
  await page.locator(MESSAGE).click();
  await shot(page, 'rain-1-paced.png');
  // 描写を読んでいる途中で、送るのをやめても、手札まで進める
  await openMenu(page, EDIT_SCENE);
  const paced = page.getByRole('checkbox', { name: /描写を1文ずつ送る/ });
  await paced.scrollIntoViewIfNeeded();
  await expect(page).toHaveScreenshot('rain-3-paced-edit.png');
  await paced.uncheck();
  await openMenu(page, STOP_EDIT);
  await readThrough(page);
  await expect(page.locator('.play .text')).toContainText('これで終わり');
  await expect(dockOf(page)).toBeVisible();
  await openMenu(page, EDIT_SCENE);
  await paced.check();
  await openMenu(page, STOP_EDIT);
  await expect(page.locator('.play .situation')).toContainText('王さまがふるえるたびに');
  await expect(dockOf(page)).toBeVisible();
  await shot(page, 'rain-2-situation.png');
  await openMenu(page, '読み返す');
  // 最初のシーンからの文が全部あり、いちばん新しい所が見えている（#330）
  await expect(page.locator('.log')).toContainText('ネルは、もう受付に立っている');
  await expect(page.locator('.log')).toContainText('パンの耳を、戸口の外へ');
  await expect(page.locator('.log p').last()).toBeInViewport();
  await expect(page).toHaveScreenshot('rain-2-log.png');
  await openStory(page);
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
  await page.getByRole('button', { name: '登録用紙を出す' }).click();
  await openLicense(page, 'リオ');
  await page.getByText('顔を変える').click();
  await expect(face('女')).toBeChecked();
  await goInn(page, 'board');
  for (const title of [BARN, '冒険者試験', '洞窟の実地試験', '村の頼まれごと', WOLVES]) {
    await expect(card(page, title)).toBeVisible();
  }
});

const KEEPSAKES = '.keepsakes .card';

async function playBarn(page: Page) {
  await readThrough(page);
  await put(page, '依頼を受ける');
  await put(page, 'かけっこ');
  await put(page, 'おしゃべり');
  await put(page, '王冠をお返しする');
}

test('1話目を通しで遊び、納屋裏に戻ると、済んだ依頼になっている', async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
  await goBarn(page);
  await greet(page, 'リオ');
  await readThrough(page);
  await put(page, '依頼を受ける');
  await shot(page, 'barn-2-yard.png');
  await card(page, 'かけっこ').click();
  await page.getByRole('button', { name: /を出す$/ }).click();
  await expect(page.locator('.flip .is-back')).toContainText('怒ったガチョウ');
  await shot(page, 'barn-2-flip.png');
  await readThrough(page);
  await put(page, 'おしゃべり');
  await put(page, '王冠をお返しする');
  // デッキに入れるカードは選ばない（決定 0066）。したことは、思い出のカードとして並ぶ（#222）
  await expect(page.locator(PICKS)).toHaveCount(0);
  await expect(page.locator(KEEPSAKES)).toHaveText([/回りこみ/, /おだて上手/, /王冠のお返し/]);
  await expect(page.locator('.trail .field-card')).toHaveText([/怒ったガチョウ/, /藁の山/]);
  await expect(page.locator('.end-gain')).toContainText('依頼達成');
  await expect(page.locator('.play')).toContainText('リオの冒険者証を裏返して');
  await expect(page.getByRole('button', { name: AGAIN })).toHaveCount(0);
  await shot(page, 'barn-3-end.png');
  await page.getByRole('button', { name: 'シナリオ選びへ' }).click();
  await expect(page.getByRole('heading', { name: HOME })).toBeVisible();
  // 1話目を終えたので、2話目が出る（#230）
  await expect(card(page, '雨あがりのポヨ')).not.toContainText('済');
  await expect(card(page, BARN)).toContainText('済');
  await expect(card(page, '冒険者試験')).toHaveCount(0);
  await shot(page, 'home-board-done.png');
  await card(page, BARN).click();
  await expect(posterEnd(page)).toContainText('依頼達成');
  await expect(page.getByRole('button', { name: ACCEPT })).toBeDisabled();
  await shot(page, 'home-poster-done.png');
  // 幅の狭いスマホでも、開いてすぐ結末カードが見える
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(posterEnd(page)).toBeInViewport({ ratio: 1 });
  await shot(page, 'home-poster-done-320.png');
  await page.setViewportSize({ width: 375, height: 667 });
  await expect(posterEnd(page)).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 390, height: 664 });
  await page.getByRole('button', { name: PUT_BACK }).click();
  await putPlace(page, '冒険者証');
  await expect(page.locator('.license-natures')).toHaveCount(0);
  await expect(memories(page)).toHaveCount(1);
  await putPlace(page, '納屋裏に戻る');
  // 1話目が済んでいても、次に始める子供は1話目から始まる
  await putPlace(page, '新しく始める');
  await greet(page, 'ミオ');
  // 途中で読み込み直しても、納屋裏から受け直せる
  await expect(page.locator('.play')).toBeVisible();
  await page.reload();
  await expect(card(page, BARN)).not.toContainText('済');
  await expect(mioIn(page, SWITCH)).toHaveAttribute(PRESSED, 'true');
  await shot(page, 'barn-0-two.png');
  await page.locator(SWITCH).getByRole('button', { name: /リオ/ }).click();
  await expect(card(page, BARN)).toContainText('済');
  await mioIn(page, SWITCH).click();
  await card(page, BARN).click();
  await page.getByRole('button', { name: ACCEPT }).click();
  await playBarn(page);
  await expect(page.locator('.end-gain')).toContainText('依頼達成');
  // 遊んでいるあいだに「戻る」を押していても、納屋裏に戻る
  await page.goto('./#/');
  await page.getByRole('button', { name: 'シナリオ選びへ' }).click();
  await expect(page.getByRole('heading', { name: HOME })).toBeVisible();
  // 性格のタグの数は、GM モードの冒険者証にだけ出る（#267）
  await putPlace(page, '冒険者証');
  await expect(licenseHead(page)).toContainText('ミオ');
  await expect(page.locator(KEEPSAKES)).toHaveCount(3);
  await setGm(page, true);
  await page.reload();
  await expect(page.locator('.license-natures')).toContainText('夢想家 1・現実主義 0');
  await expect(memories(page)).toHaveCount(1);
  await shot(page, 'home-license-natures.png');
  await setGm(page, false);
  await page.reload();
  // GM モードでなければ、酒場の URL を開いても納屋裏が出る。どの画面にも酒場は出ない（#265）
  await page.goto('./#/ledger');
  await expect(page.getByRole('heading', { name: HOME })).toBeVisible();
  await page.goto('./#/rules');
  await expect(page.getByRole('heading', { name: 'ルール', exact: true })).toBeVisible();
  await expect(page.getByText('酒場')).toHaveCount(0);
  // 酒場で作った冒険者は名簿に残り、納屋裏には子供だけが並ぶ
  await registerMio(page);
  await expect(page.locator('.roster .card')).toHaveCount(3);
  await goBarn(page);
  await expect(page.locator(SWITCH).getByRole('button')).toHaveCount(2);
});

test('シナリオ選びと冒険者証', async ({ page }) => {
  await makeCharacter(page);
  await putPlace(page, '酒場を出る');
  await shot(page, 'door-gm.png');
  await card(page, '冒険者の酒場').click();
  await shot(page, 'home.png');
  await expect(stripOf(page)).toHaveCount(0);
  await openLicense(page, 'リオ');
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
  await expect(page.locator('.license .credit-list')).toContainText('女の影絵');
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
  await openLicense(page, 'ミオ');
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

test('冒険者試験を通しで遊ぶ', async ({ page }) => {
  await makeCharacter(page);
  await start(page, '冒険者試験');
  await shot(page, 'exam-1-desk.png');
  await card(page, 'よろしくお願いします').click();
  // 選んだカードは持ち上がるが、「このシーンの行動」「手札」の見出しには重ならない（#170）
  await page.waitForTimeout(400);
  await shot(page, 'exam-1-chosen.png');
  await page.getByRole('button', { name: /を出す$/ }).click();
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

const RETITLED = 'ギルドの受付（直した）';

async function gmOn(page: Page) {
  await page.goto('./#/settings');
  await page.getByRole('checkbox', { name: 'GM モード' }).check();
}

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

test('おうちを聞く画面で「やめる」を出すと、受付から戻る（#319）', async ({ page }) => {
  await goBarn(page);
  await page.getByRole('button', { name: GO_DESK }).click();
  await page.getByRole('textbox').fill('リオ');
  await page.getByRole('button', { name: '名乗る' }).click();
  // 幅も高さも小さいスマホでも、聞かれていることとカードがいっしょに見える
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(page.getByText('おうちは、どこですか？')).toBeInViewport({ ratio: 1 });
  await shot(page, 'create-3-birth-320.png');
  await put(page, 'やめる');
  await expect(card(page, HOME)).toBeVisible();
  await expect(page.locator('.tabbar')).toBeVisible();
});

test('見本帳', async ({ page }) => {
  await page.goto('./#/catalog');
  await shot(page, 'catalog.png');
});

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
  await expect(page).toHaveScreenshot('wolves-3-log.png');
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

const memories = (page: Page) => page.locator('.memory');

/** 下に固定した手札が揺れないように、いちばん上に戻してから撮る */
async function shotFromTop(page: Page, name: string) {
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await shot(page, name);
}

async function fleeWolves(page: Page) {
  await put(page, '引き受ける');
  await put(page, '足跡を追う');
  await put(page, '逃げる');
}

const posterEnd = (page: Page) => page.locator('.poster .end-card');
const firstCard = (page: Page) => dockOf(page).locator('.slot button').first();

async function fightOn(page: Page, luck: number, until: string) {
  await page.evaluate((n) => {
    Math.random = () => n;
  }, luck);
  for (let i = 0; i < 40 && (await page.locator(until).count()) === 0; i++) {
    await firstCard(page).click();
    await page.getByRole('button', { name: /を出す$/ }).click();
    await readThrough(page);
  }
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

test('冒険者証で装備を付け替える', async ({ page }) => {
  await makeCharacter(page);
  await start(page, WOLVES);
  await put(page, '引き受ける');
  await openLicense(page, 'リオ');
  await page.locator('.gear-item', { hasText: '戦斧' }).getByRole('button').click();
  await page.locator('.gear-item', { hasText: '木の盾' }).getByRole('button').click();
  await shot(page, 'gear-license.png');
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
  // 顔ぶれは開いたまま。カードを出すと閉じる
  await expect(stripOf(page)).toBeVisible();
  await put(page, 'カイに先を行かせる');
  await expect(stripOf(page)).toHaveCount(0);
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
  await putPlace(page, PARTY);
  await shot(page, 'escort-2-party.png');
  // カードを選んでいるあいだは隠れ、戻すとまた出る
  await firstCard(page).click();
  await expect(stripOf(page)).toBeHidden();
  await page.getByRole('button', { name: PUT_BACK }).click();
  await expect(stripOf(page)).toBeVisible();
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
  await shotFromTop(page, 'home-license-clears.png');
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

const CLOSE = '閉じる';
const scenes = (page: Page) => page.locator('.scene-card');
const ABOUT = '依頼の説明';
const flow = (page: Page) => page.getByRole('button', { name: 'シーンの流れ' }).click();

test('書くで、冒険者試験のシーンを部品のフォームで直す', async ({ page }) => {
  await page.goto('./#/settings');
  await expect(page.getByRole('link', { name: 'シナリオ編集' })).toHaveCount(0);
  const help = page.getByText('シナリオを書く人向けの道具を出す');
  await expect(help).toBeHidden();
  await page.getByRole('button', { name: 'GM モードの助け' }).click();
  await expect(help).toBeVisible();
  await page.getByRole('button', { name: 'GM モードの助け' }).click();
  await expect(help).toBeHidden();
  await gmOn(page);
  await page.getByRole('link', { name: 'シナリオ編集' }).click();
  await card(page, '冒険者試験').click();
  // 初めは依頼の説明が出て、スクロールせずに直せる。見本のカードもすぐ変わる（#309）
  await expect(page.getByLabel('シナリオ名', { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(page.getByLabel(/^ひとこと/)).toBeInViewport({ ratio: 1 });
  await shot(page, 'write-1-about.png');
  await page.getByLabel('雰囲気1').fill('緊迫');
  await expect(page.locator('.quest-sample')).toContainText('試験×緊迫');
  await expect(page.getByRole('button', { name: '依頼の説明の直しを PR にする' })).toBeEnabled();
  await flow(page);
  await expect(page.getByRole('button', { name: '依頼の説明の直しを PR にする' })).toBeEnabled();
  await page.getByRole('button', { name: ABOUT, exact: true }).click();
  await expect(page.getByLabel('雰囲気1')).toHaveValue('緊迫');
  await page.getByLabel('雰囲気1').fill('');
  await expect(page.getByRole('button', { name: /の直しを PR にする/ })).toBeDisabled();
  await flow(page);
  await shot(page, 'write-1-board.png');
  const scene = scenes(page).nth(1);
  await scene.scrollIntoViewIfNeeded();
  const spot = await scene.boundingBox();
  await scene.click();
  await page.getByLabel('シーン名', { exact: true }).fill(RETITLED);
  await page.getByLabel(/^シーンの目的（/).fill('荷を運びきる');
  await page.getByLabel('シーンの種別').selectOption('障害');
  const phase = page.getByLabel('フェイズ');
  await expect(phase.locator('option:checked')).toHaveText('ミドル（自動）');
  await phase.selectOption('クライマックス');
  await expect(page).toHaveScreenshot('write-1-scene.png');
  const cast = page.getByRole('group', { name: '登場するもの' });
  const goose = cast.getByRole('button', { name: 'ガチョウの母さん' });
  const toto = cast.getByRole('button', { name: TOTO, exact: true });
  await toto.scrollIntoViewIfNeeded();
  const stood = await toto.boundingBox();
  await toto.click();
  await expect(page.locator('.cast-looks')).toBeVisible();
  // 下に欄が増えても、押したボタンは動かない
  expect((await toto.boundingBox())?.y).toBe(stood?.y);
  await goose.click();
  await expect(goose).toHaveAttribute(PRESSED, 'true');
  await expect(page).toHaveScreenshot('write-1-cast.png');
  await goose.click();
  // 選んだ NPC の見た目と癖が、描写を書く手がかりに出る（#303）
  const looks = page.locator('.cast-looks');
  await expect(looks).toContainText('麦わら色の短い髪');
  await expect(looks).not.toContainText('ネル');
  await looks.scrollIntoViewIfNeeded();
  await expect(page).toHaveScreenshot('write-1-looks.png');
  await page.getByRole('button', { name: CLOSE }).click();
  await expect(scene).toContainText(/障害.*直した.*荷を運びきる/);
  await expect(scene.getByRole('img')).toHaveCount(1);
  await expect(scene.getByAltText(TOTO)).toBeVisible();
  expect((await scene.boundingBox())?.x).toBe(spot?.x);
  await expect(page.getByRole('heading', { name: 'クライマックス' })).toBeVisible();
  await expect(page.getByRole('button', { name: '1シーンの直しを PR にする' })).toBeEnabled();
  await scenes(page).first().click();
  const names = page.getByLabel('カード名');
  const before = await names.count();
  await page.getByRole('button', { name: '行動カードを足す' }).click();
  await expect(names).toHaveCount(before + 1);
  // 描写を1文ずつ送るかを、シーンごとに選べる。結末では選べない（#316）
  const paced = page.getByRole('checkbox', { name: /描写を1文ずつ送る/ });
  await expect(paced).not.toBeChecked();
  await paced.check();
  await expect(paced).toBeChecked();
  await page.getByRole('checkbox', { name: /結末のシーン/ }).check();
  await expect(paced).toHaveCount(0);
  await page.getByRole('checkbox', { name: /結末のシーン/ }).uncheck();
  await expect(paced).not.toBeChecked();
});

test('シナリオ編集の直しは、ほかの画面へ移っても、読み込み直しても残り、破棄できる', async ({
  page,
}) => {
  await gmOn(page);
  const open = async () => {
    await page.getByRole('link', { name: 'シナリオ編集' }).click();
    await card(page, '洞窟の実地試験').click();
  };
  await open();
  await flow(page);
  await scenes(page).filter({ hasText: '広間の戦い' }).click();
  const hp = page.getByLabel('HP').first();
  // 消している途中の空の欄で離れても、直しが読めなくならない
  await hp.fill('7');
  await hp.fill('');
  await page.getByRole('button', { name: CLOSE }).click();
  await page.getByRole('link', { name: '世界観' }).click();
  await page.getByRole('link', { name: 'シナリオ編集' }).click();
  await expect(card(page, '洞窟の実地試験')).toContainText('編集中');
  await expect(card(page, '冒険者試験')).not.toContainText('編集中');
  await shot(page, 'write-0-pick.png');
  await page.reload();
  // 最後に開いていたタブが出る（#309）
  await open();
  await scenes(page).filter({ hasText: '広間の戦い' }).click();
  await expect(hp).toHaveValue('7');
  await page.getByRole('button', { name: CLOSE }).click();
  await expect(page.getByRole('button', { name: '1シーンの直しを PR にする' })).toBeEnabled();
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: '編集内容を破棄' }).click();
  await expect(page.getByRole('button', { name: /の直しを PR にする/ })).toBeDisabled();
  await page.getByRole('button', { name: 'シナリオ選びへ' }).click();
  await expect(page.getByText('編集中')).toHaveCount(0);
});

test('低い画面で、一覧の下のシナリオを選んでも、依頼の説明の上から始まる（#309）', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await gmOn(page);
  await page.getByRole('link', { name: 'シナリオ編集' }).click();
  await page.locator('.write-scenarios button').last().click();
  const title = page.getByLabel('シナリオ名', { exact: true });
  await expect(title).toBeInViewport({ ratio: 1 });
  const y = (await title.boundingBox())?.y;
  await title.fill('');
  expect((await title.boundingBox())?.y).toBe(y);
});

test('書くで、冒険者試験をコピーして、シーンを消す', async ({ page }) => {
  await gmOn(page);
  await page.getByRole('link', { name: 'シナリオ編集' }).click();
  await card(page, '冒険者試験').click();
  // コピーして新しいシナリオにすると、直していなくても PR にできる（#168）
  await page.getByText('コピーして新しいシナリオにする').click();
  await page.getByLabel(/新しいシナリオの id/).fill('exam-2');
  await page.getByLabel('新しいシナリオ名').fill('冒険者試験・裏');
  await page.getByRole('button', { name: 'コピーする' }).click();
  await expect(page.getByText('scenarios/exam-2.json を足します')).toBeVisible();
  const pr = page.getByRole('button', { name: '新しいシナリオとして PR にする' });
  await expect(pr).toBeEnabled();
  // 雰囲気は3つまで。空の欄は無いものとして扱い、空にしても PR にできる（#187）
  await page.getByLabel('雰囲気1').fill('　');
  await expect(page.locator('.problems')).toHaveCount(0);
  await expect(pr).toBeEnabled();
  await page.getByLabel('雰囲気1').fill('腕試し');
  await page.getByLabel('雰囲気3').fill('緊迫');
  await flow(page);
  // 始まりのシーンは消せない。ほかのシーンを消すと、そこへ行く結果が検査の問題になる
  await scenes(page).first().click();
  await expect(page.getByRole('button', { name: 'このシーンを消す' })).toHaveCount(0);
  await page.getByRole('button', { name: CLOSE }).click();
  await scenes(page).nth(1).click();
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'このシーンを消す' }).click();
  await expect(page.locator('.problems li').first()).toBeVisible();
  await expect(pr).toBeDisabled();
  await shot(page, 'write-2-copy.png');
});

test('書くで、洞窟の実地試験の配るカードと戦闘を直す', async ({ page }) => {
  await gmOn(page);
  await page.getByRole('link', { name: 'シナリオ編集' }).click();
  await card(page, '洞窟の実地試験').click();
  await flow(page);
  await scenes(page).filter({ hasText: '面接' }).first().click();
  await expect(page.getByLabel('カードの持ち主').first()).toHaveValue('mina');
  await page.getByRole('button', { name: CLOSE }).click();
  await scenes(page).filter({ hasText: '広間の戦い' }).click();
  const foes = page.getByLabel(/^敵の名前/);
  await expect(foes).toHaveCount(3);
  await page.getByRole('button', { name: 'この敵を複製' }).first().click();
  await expect(foes).toHaveCount(4);
  await expect(foes.last()).toHaveValue('手下A');
  await expect(page.getByLabel('勝ったら')).toHaveValue('fought');
  await expect(page).toHaveScreenshot('write-3-battle.png');
});

const PEEK = '.world-peek';
const MORE = 'くわしく';
const WORLD_LINK = '.world-link';
const worldNode = (page: Page, name: string) => page.locator('.world-node', { hasText: name });

test('世界観カード（#221）', async ({ page }) => {
  // GM モードでなければ、どこにも出ない
  await page.goto('/#/world');
  await expect(page.locator('.world')).toHaveCount(0);
  await expect(page.getByRole('link', { name: '世界観' })).toHaveCount(0);
  await gmOn(page);
  await page.getByRole('link', { name: '世界観' }).click();
  await page.getByRole('button', { name: 'つながり', exact: true }).click();
  await expect(page.locator(WORLD_LINK, { hasText: '友だち' })).toBeVisible();
  await shotFromTop(page, 'world-1-graph.png');
  // カードを押すと、そのカードがまん中になり、短い説明が浮かぶ。画面は動かない
  const y = await page.evaluate(() => window.scrollY);
  await worldNode(page, 'ガチョウ').dispatchEvent('click');
  await expect(page.locator(PEEK)).toContainText('庭でひなを育てている');
  await expect(page).toHaveScreenshot('world-2-peek.png');
  await page.getByRole('button', { name: MORE }).click();
  const detail = page.locator('.world-detail');
  await detail.getByRole('button', { name: 'ネル' }).click();
  await expect(detail).toContainText('納屋裏の冒険者ギルド（樽の受付・報告・依頼達成）');
  await expect(detail).toContainText('きょうの依頼は「ドラゴン退治」');
  await detail.getByRole('button', { name: TOTO }).click();
  await expect(detail.getByRole('heading')).toHaveText(TOTO);
  // 閉じると、図の見ていた位置のまま、カードも選ばれたまま。もう一度押すと、やめる
  await page.getByRole('button', { name: CLOSE }).click();
  await expect(detail).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(y);
  // 窓の中でたどった先が、図のまん中になる
  await expect(page.locator(WORLD_LINK, { hasText: 'あこがれる？' })).toBeVisible();
  await expect(worldNode(page, TOTO)).toHaveAttribute(PRESSED, 'true');
  await worldNode(page, TOTO).click();
  await expect(page.locator(PEEK)).toHaveCount(0);
  // 低い画面で、下に出すとカードを隠すときは、上に出す。× でもやめられる
  await page.setViewportSize({ width: 390, height: 420 });
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await worldNode(page, TOTO).dispatchEvent('click');
  await expect(page.locator(`${PEEK}.high`)).toBeVisible();
  await page.getByRole('button', { name: '選ぶのをやめる' }).click();
  await expect(page.locator(PEEK)).toHaveCount(0);
  await page.getByLabel('まん中に出すカード').selectOption('鍛冶屋');
  await expect(page.locator('.world')).toContainText('つながりは、まだ無い');
  await page.getByLabel('まん中に出すカード').selectOption('ポヨ');
  await expect(page.locator(WORLD_LINK, { hasText: 'ついていく' })).toBeVisible();
});

test('世界観カードを、図の画面から直す（#225）', async ({ page }) => {
  await gmOn(page);
  await page.goto('./#/world');
  await page.getByRole('button', { name: 'つながり', exact: true }).click();
  const node = (name: string) => worldNode(page, name);
  await page.getByRole('button', { name: 'カードを足す' }).click();
  await page.getByLabel('名前').fill('パン焼き小屋');
  await expect(node('パン焼き小屋')).toBeVisible();
  // 続けて足して1本消しても、図には1本だけ残る
  await page.getByRole('button', { name: 'つながりを足す' }).click();
  await page.getByRole('button', { name: 'つながりを足す' }).click();
  const lines = page.locator('.world-graph svg > g');
  const links = await lines.count();
  await page.locator('.world-link-form').first().getByRole('button', { name: '消す' }).click();
  await expect(lines).toHaveCount(links - 1);
  // ことばを書くまでは、PR にできない
  const pr = page.getByRole('button', { name: '直しを PR にする' });
  const edit = page.getByRole('button', { name: 'このカードを直す' });
  await expect(pr).toBeDisabled();
  await page.getByLabel('相手').selectOption('庭');
  await page.getByLabel('つながりのことば').fill('水路でつながる');
  await expect(page.locator(WORLD_LINK, { hasText: '水路でつながる' })).toBeVisible();
  await expect(pr).toBeEnabled();
  await page.getByRole('button', { name: CLOSE }).click();
  await shotFromTop(page, 'world-3-changed.png');
  // 読み込み直しても、直しは残る。話に出てくるカードは消せず、足したカードは消せる
  await page.reload();
  await page.getByRole('button', { name: 'つながり', exact: true }).click();
  await page.getByLabel('まん中に出すカード').selectOption('ネル');
  await page.locator('.world-node[aria-pressed=true]').click();
  await page.getByRole('button', { name: MORE }).click();
  await edit.click();
  await expect(page.getByRole('button', { name: 'このカードを消す' })).toBeDisabled();
  await page.getByRole('button', { name: '直し終える' }).click();
  await page.getByRole('button', { name: CLOSE }).click();
  await page.getByLabel('まん中に出すカード').selectOption('パン焼き小屋');
  await node('パン焼き小屋').click();
  await page.getByRole('button', { name: MORE }).click();
  await edit.click();
  page.once('dialog', (d) => {
    expect(d.message()).toContain('つながり1本も');
    void d.accept();
  });
  await page.getByRole('button', { name: 'このカードを消す' }).click();
  await expect(node('パン焼き小屋')).toHaveCount(0);
  await expect(pr).toHaveCount(0);
});

test('世界観カードを、カードプールとして見る（#228）', async ({ page }) => {
  await gmOn(page);
  await page.goto('./#/world');
  const cards = page.locator('.world-pool .card');
  await page.getByRole('button', { name: 'カード', exact: true }).click();
  await expect(cards).toHaveCount(28);
  await shotFromTop(page, 'world-4-pool.png');
  await page.getByRole('button', { name: 'NPC', exact: true }).click();
  await expect(cards).toHaveCount(5);
  const story = page.getByLabel('シナリオ');
  await story.selectOption('納屋裏の冒険者ギルド');
  await expect(cards.filter({ hasText: 'ネル' })).toContainText('樽の受付・報告・依頼達成');
  await shotFromTop(page, 'world-5-story.png');
  await story.selectOption('まだどのシナリオにも登場しない');
  await expect(cards.filter({ hasText: 'ネル' })).toHaveCount(0);
  await story.selectOption('すべてのシナリオ');
  await page.getByRole('button', { name: 'NPC', exact: true }).click();
  // モンスター図鑑（#269）
  await page.getByRole('button', { name: 'モンスター', exact: true }).click();
  await expect(cards).toHaveCount(3);
  await cards.filter({ hasText: 'ポヨ' }).click();
  await expect(page.getByRole('dialog')).toContainText('洞窟のスライムと、同じ生き物');
  await expect(page.getByRole('dialog')).toContainText('見た目：まりのように丸く');
  await expect(page).toHaveScreenshot('world-7-monster.png');
  await page.getByRole('dialog').getByRole('button', { name: '庭' }).click();
  // どこの中にあるかをたどって、外へ出たり、中へ入ったりできる
  await page.getByRole('navigation', { name: 'どこの中にあるか' }).getByText('トトの家').click();
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('トトの家');
  await expect(page).toHaveScreenshot('world-7-inside.png');
  await page.getByRole('button', { name: CLOSE }).click();
  await page.getByRole('button', { name: 'モンスター', exact: true }).click();
  // 押すと、窓が重なって詳しく見える。閉じると、見ていた位置のまま
  await cards.filter({ hasText: 'ギルドのある街' }).scrollIntoViewIfNeeded();
  const at = await page.evaluate(() => window.scrollY);
  // click() は押す前に自分で動かすので、押すことだけを送る
  await cards.filter({ hasText: '先輩の冒険者' }).dispatchEvent('click');
  const modal = page.getByRole('dialog');
  await expect(modal).toContainText('友だち');
  await expect(modal.locator('.world-art')).toBeVisible();
  await modal.getByText('利用素材').click();
  await expect(modal).toContainText('人の影絵');
  await page.getByRole('button', { name: CLOSE }).click();
  await expect(modal).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(at);
  await page.getByRole('button', { name: 'カードを足す' }).click();
  await modal.getByRole('button', { name: '建物' }).click();
  await expect(modal.getByLabel(/^タグ/)).toHaveValue('建物');
  const want = modal.getByLabel('欲しいもの');
  await expect(want).toHaveCount(0);
  await modal.getByLabel('種類').selectOption('NPC');
  await want.fill('静かな寝床');
  await modal.getByLabel('見た目').fill('白いひげ');
  await modal.getByLabel('癖').fill('ひげをなでる');
  await modal.getByRole('button', { name: '直し終える' }).click();
  await expect(modal).toContainText('欲しいもの：静かな寝床');
  await expect(modal).toContainText('見た目：白いひげ');
  await expect(modal).toContainText('癖：ひげをなでる');
  await expect(page).toHaveScreenshot('world-6-want.png');
  await modal.getByRole('button', { name: 'このカードを直す' }).click();
  await want.fill('');
  await modal.getByLabel('見た目').fill('');
  await modal.getByLabel('癖').fill('');
  await modal.getByLabel('種類').selectOption('情報');
  await expect(page.locator('.world-pool .card.info')).toHaveCount(2);
  // 窓の高さは画面に合わせて変わるので、見えているところだけを撮る
  await expect(page).toHaveScreenshot('world-6-modal.png');
  await modal.getByRole('button', { name: '直し終える' }).click();
  // 図へ移っても、同じカードが選ばれている
  await modal.getByRole('button', { name: 'つながりを見る' }).click();
  await expect(worldNode(page, '新しいカード')).toHaveAttribute(PRESSED, 'true');
  await expect(worldNode(page, '新しいカード')).toBeInViewport();
  // カードへ戻ると、窓は開かず、前に見ていた位置から始まる
  await page.getByRole('button', { name: 'カード', exact: true }).click();
  await expect(modal).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('世界観カードを、村から中へ辿る（#284）', async ({ page }) => {
  await gmOn(page);
  await page.goto('./#/world');
  const cards = page.locator('.world-pool .card');
  const place = page.locator('.world').getByRole('heading', { level: 2 });
  const path = page.getByRole('navigation', { name: 'いまいる所' });
  await expect(place).toHaveText('村');
  await expect(cards).toHaveCount(11);
  await shotFromTop(page, 'world-8-village.png');
  await cards.filter({ hasText: 'トトの家' }).click();
  await expect(place).toHaveText('トトの家');
  // 足したカードは、いまいる所に入る
  await page.getByRole('button', { name: 'カードを足す' }).click();
  await page.getByLabel('名前').fill('台所');
  await page.getByRole('button', { name: CLOSE }).click();
  await expect(cards.filter({ hasText: '台所' })).toBeVisible();
  await shotFromTop(page, 'world-8-house.png');
  // 中が無いカードは、窓で読む
  await cards.filter({ hasText: '先輩の冒険者' }).click();
  await expect(page.getByRole('dialog')).toContainText('先輩として、たよりにされること');
  await page.getByRole('button', { name: CLOSE }).click();
  // いまいる所を消すと、中にあったカードといっしょに、1つ外へ出る
  await path.getByRole('button', { name: '村' }).click();
  await cards.filter({ hasText: '猟師の家' }).click();
  await page.getByRole('button', { name: MORE }).click();
  await page.getByRole('button', { name: 'このカードを直す' }).click();
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'このカードを消す' }).click();
  await expect(place.first()).toHaveText('村');
  await expect(cards.filter({ hasText: 'ポヨの数を見て' })).toBeVisible();
  await path.getByRole('button', { name: '世界全体' }).click();
  await expect(cards.filter({ hasText: 'ポヨ' })).toBeVisible();
  await shotFromTop(page, 'world-8-outside.png');
});
