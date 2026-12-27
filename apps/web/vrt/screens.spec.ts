import { expect, test, type Page } from '@playwright/test';

const TOTO = 'トト';
/** 押して選ぶボタンの、選んでいるかの印 */
const PRESSED = 'aria-pressed';

/**
 * 遊ぶ画面を撮って、main の見た目と比べる（#13）。撮る範囲は docs/process.md「見た目の比べ合わせ」。
 * 名前でカードを押すので、見た目を変えずに中身を書き直したとき（#9 など）も、同じ手順で撮れる。
 */

/** 縦に長い画面も、下まで撮る */
const shot = (page: Page, name: string) => expect(page).toHaveScreenshot(name, { fullPage: true });

const card = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(name) });

/** メッセージの窓（#50）を、読み終えたことにして閉じる。ふつうは readThrough で、人と同じく1通ずつ読む（#127） */
const skip = (page: Page) => page.getByRole('button', { name: 'とばす' }).click();

/** 手札のカードを選んで、「出す」で場に出し、結果を1通ずつ読み終える（#11・#50・#127） */
async function put(page: Page, name: string) {
  await card(page, name).click();
  await page.getByRole('button', { name: /を出す$/ }).click();
  await readThrough(page);
}

/** 応えを読むメッセージの窓 */
const MESSAGE = 'button.message';

/**
 * メッセージの窓を、人と同じく1通ずつ押して読み終える（#127）。
 * とばすだけのテストでは、1通ずつ送ると戦闘に入るときに窓が1通目へ戻り続ける不具合を見逃した（#125）。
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

/** 酒場のページへ（#183・#195）。スマホの「戻る」と同じく、URL の # だけを替える */
const goInn = (page: Page, to: 'inn' | 'ledger' | 'board' | 'license') => page.goto(`./#/${to}`);

/** 画面の下に持つ手札 */
const DOCK = '.hand-dock';

/** 画面の下の手札 */
const dockOf = (page: Page) => page.locator(DOCK);

/** 宿帳のページの見出し */
const ledgerHead = (page: Page) => page.getByRole('heading', { name: '宿帳' });

/** 冒険者証の上の段（顔と名前） */
const licenseHead = (page: Page) => page.locator('.license-head');

/** 開いたパーティーの顔ぶれ */
const stripOf = (page: Page) => page.locator('.party-strip');

/** 顔ぶれを開くカード */
const PARTY = 'パーティー';

/** 酒場でもシナリオでも、「パーティー」のカードを開き、冒険者のカードからその人の冒険者証へ移る（#197） */
async function openLicense(page: Page, name: string) {
  await putPlace(page, PARTY);
  await page
    .locator('.party-strip')
    .getByRole('button', { name: new RegExp(name) })
    .click();
}

/** 冒険者証の、人を切り替えるカードの並び */
const SWITCH = '.license-switch';

/** カードの並び（名簿・冒険者証の切り替え）の中の、ミオのカード */
const mioIn = (page: Page, row: string) => page.locator(row).getByRole('button', { name: /ミオ/ });

/** どのページの手札にもある、酒場のトップへ戻るカード */
const BACK = '酒場に戻る';

/** 酒場の手札の、行き先のカードを押す（#195） */
const putPlace = (page: Page, name: string) => dockOf(page).getByRole('button', { name }).click();

/**
 * GM モードにしてから run をし、元に戻す（#218）。隠している依頼を開くときと、生まれと職業を持つ冒険者を作るときに使う。
 * 画面は、次にページを移ったときに、替えた GM モードで描き直される
 */
async function asGm(page: Page, run: () => Promise<void>) {
  const set = (v: string | null) =>
    page.evaluate((x) => {
      const key = 'cartagraph.gm';
      const old = localStorage.getItem(key);
      if (x) localStorage.setItem(key, x);
      else localStorage.removeItem(key);
      return old;
    }, v);
  const was = await set('on');
  await run();
  await set(was);
}

/** シナリオを始める：掲示板のページで依頼のカードを押し、貼り紙を読んで受ける（#183） */
const start = (page: Page, title: string) =>
  asGm(page, async () => {
    await goInn(page, 'board');
    await card(page, title).click();
    await page.getByRole('button', { name: ACCEPT }).click();
  });

/** 受付嬢ごっこで名前と顔を答え、1話目を始める（#218） */
async function greet(page: Page, name: string) {
  await page.getByRole('textbox').fill(name);
  await page.getByRole('button', { name: '名乗る' }).click();
  await page.getByRole('button', { name: 'かいてもらう' }).click();
}

/**
 * ランダムに決まるものを固定する（#52）：生まれは山の村、職業は戦士になる。そのあとは 0 を返す。
 * カード名で遊ぶ手順を、いつも同じ手札で撮るため。
 * 読み込み中にも Math.random は呼ばれる（#60）ので、ページを開いてから、ランダムに決める直前に差しかえる。
 */
const fixLots = (page: Page) =>
  page.evaluate(() => {
    const lots = [0.3, 0.8];
    Math.random = () => lots.shift() ?? 0;
  });

/** 貼り紙に「項目：値」で並ぶ、シナリオの情報（#187） */
const facts = (page: Page) => page.locator('.poster-facts');

/** 酒場の名簿で、パーティーに入っている冒険者のカード（#147） */
const inParty = (page: Page) => page.locator('.roster [aria-pressed="true"]');

/** 生まれと職業を持つ冒険者を、GM モードの登録で作る（#218） */
async function makeCharacter(page: Page) {
  await goInn(page, 'inn');
  await asGm(page, async () => {
    await page.reload();
    await page.getByRole('textbox').fill('リオ');
    await fixLots(page);
    await page.getByRole('button', { name: '登録用紙を出す' }).click();
  });
}

/** 結末で見せる、見つけたカード */
const PICKS = '.picks button.card';
/** 冒険者証の、冒険者デッキのカード */
const deckOf = (page: Page) => page.locator('.license .hand').first();
/** 選んだカードを冒険者デッキに加えるボタン（#220） */
const ADD = 'デッキに加える';
/** 狼から逃げたときに見つかる、要らないカード */
const SCENT = '獣の気配';
/** 決めたあとの知らせ */
const TAKEN = '.found-taken';
/** 旅路ボードのタブ（#213） */
const ROAD = '旅路ボード';
/** 旅路ボードの場所を押すと開く、そこで起きたこと */
const DETAIL = '.trail-detail';

/** よく遊ぶ依頼と、いつも同じにする日時 */
const BARN = '納屋裏の冒険者ギルド';
const WOLVES = '森の狼退治';
const ESCORT = '街道の護衛';
const ACCEPT = 'この依頼を受ける';
const AGAIN = 'もう一度';
const TODAY = '2026-12-24T12:00:00+09:00';

/** 登録で配られたカード */
const dealtTo = (page: Page) => page.locator('.hand .card');

/** 酒場の名簿から、二人目のミオの登録用紙を出す。二人目の登録は、やめて戻れる（#132） */
async function registerMio(page: Page) {
  await goInn(page, 'ledger');
  await asGm(page, async () => {
    await putPlace(page, '新しく登録');
    await expect(page.getByRole('button', { name: 'やめる' })).toBeVisible();
    await page.getByRole('textbox').fill('ミオ');
    await fixLots(page);
    await page.getByRole('button', { name: '登録用紙を出す' }).click();
  });
}

test('キャラクター作り', async ({ page }) => {
  // 「遊ぶ」には酒場のカードが1枚。押すと酒場に入り、下のメニューは隠れる（#195）
  await page.goto('./');
  await shot(page, 'door.png');
  // 酒場の絵の利用素材は、酒場の外で確かめられる
  await page.getByText('利用素材').click();
  await expect(page.locator('.credit-list')).toContainText('ジョッキ');
  await expect(page.locator('.tabbar')).toBeVisible();
  await card(page, '冒険者の酒場').click();
  await expect(page.locator('.tabbar')).toBeHidden();
  // 受付嬢ごっこで、名前と顔だけを答える（#218）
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
  await page.getByRole('radio', { name: '女' }).check({ force: true });
  await shot(page, 'create-2-face.png');
  await page.getByRole('button', { name: 'かいてもらう' }).click();
  // そのまま1話目が始まり、選んだ顔と、子供の手札を持っている
  await expect(page.locator('.play')).toContainText('樽の受付');
  await shot(page, 'barn-1-desk.png');
  await openLicense(page, 'リオ');
  await expect(licenseHead(page)).toContainText('農村の子供');
  await expect(deckOf(page).locator('.card')).toHaveCount(3);
  await shot(page, 'barn-1-license.png');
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
  // 隠している依頼も、掲示板に出る（#218）
  await goInn(page, 'board');
  for (const title of [BARN, '冒険者試験', '洞窟の実地試験', '村の頼まれごと', WOLVES]) {
    await expect(card(page, title)).toBeVisible();
  }
});

/** 1話目で、横を走り抜けたときに見つかるカード */
const FEINT = '裏をかく';
/** 思い出のカード（#222） */
const KEEPSAKES = '.keepsakes .card';

/** 1話目を、ガチョウの横を走り抜け、藁の山に飛びこんで終える（#218） */
async function playBarn(page: Page) {
  await readThrough(page);
  await put(page, '依頼を受ける');
  await put(page, 'かけっこ');
  await put(page, 'おしゃべり');
  await put(page, '王冠をお返しする');
}

test('1話目を通しで遊び、済んだ依頼になる', async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
  await goInn(page, 'inn');
  await greet(page, 'リオ');
  await readThrough(page);
  await put(page, '依頼を受ける');
  await shot(page, 'barn-2-yard.png');
  // ごっこの面が、本当の面に裏返る
  await card(page, 'かけっこ').click();
  await page.getByRole('button', { name: /を出す$/ }).click();
  await expect(page.locator('.flip .is-back')).toContainText('怒ったガチョウ');
  await shot(page, 'barn-2-flip.png');
  await readThrough(page);
  await put(page, 'おしゃべり');
  await put(page, '王冠をお返しする');
  // デッキに入れるか選ぶカードは1枚。したことは、思い出のカードとして並ぶ（#222）
  await expect(page.locator(PICKS)).toHaveText([new RegExp(FEINT)]);
  await expect(page.locator(KEEPSAKES)).toHaveText([/回りこみ/, /おだて上手/, /王冠のお返し/]);
  await expect(page.locator('.trail .field-card')).toHaveText([/怒ったガチョウ/, /藁の山/]);
  await page.getByRole('button', { name: ADD }).click();
  await expect(page.locator(TAKEN)).toContainText('デッキに入った');
  await expect(page.locator('.end-gain')).toContainText('依頼達成');
  await expect(page.getByRole('button', { name: AGAIN })).toHaveCount(0);
  await shot(page, 'barn-3-end.png');
  await page.getByRole('button', { name: 'シナリオ選びへ' }).click();
  // トップの件数も、掲示板も、済んだ依頼を数えない。隠した依頼は、すべての貼り紙にも出ない
  await expect(page.getByText('いまのパーティーで受けられる依頼は無い')).toBeVisible();
  await goInn(page, 'board');
  await expect(card(page, BARN)).toHaveCount(0);
  await page.getByRole('button', { name: /すべての貼り紙/ }).click();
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
  await page.getByRole('button', { name: '掲示板に戻す' }).click();
  await goInn(page, 'license');
  await expect(deckOf(page)).toContainText(FEINT);
  await expect(memories(page)).toHaveCount(1);
  // 1話目が済んでいても、次に始める子供は1話目から始まる
  await goInn(page, 'ledger');
  await putPlace(page, '新しく登録');
  await greet(page, 'ミオ');
  // 途中で読み込み直しても、掲示板から受け直せる
  await expect(page.locator('.play')).toBeVisible();
  await page.reload();
  await card(page, BARN).click();
  await page.getByRole('button', { name: ACCEPT }).click();
  await playBarn(page);
  await expect(page.locator('.end-gain')).toContainText('依頼達成');
  // カードを選ばずに読み込み直しても、冒険者証で選べる。冒険の記憶にも、加えたカードとして出る（#220）
  await page.reload();
  await goInn(page, 'license');
  await expect(page.locator(PICKS)).toHaveCount(1);
  await expect(memories(page)).not.toContainText('加えなかったカード');
  await shot(page, 'home-license-finds.png');
  // すべて外すと、どれも加えずに決められる
  const finds = page.locator(PICKS);
  await finds.click();
  await expect(page.getByRole('button', { name: 'どれも加えない' })).toBeVisible();
  await finds.click();
  await page.getByRole('button', { name: ADD }).click();
  await expect(page.locator(PICKS)).toHaveCount(0);
  await expect(deckOf(page)).toContainText(FEINT);
  await expect(page.locator(KEEPSAKES)).toHaveCount(3);
  await memories(page).locator('summary').click();
  await expect(memories(page)).toContainText('デッキに加えたカード：「裏をかく」');
  await goInn(page, 'board');
  await expect(card(page, BARN)).toHaveCount(0);
  await goInn(page, 'ledger');
  await expect(inParty(page)).toHaveCount(1);
  await expect(inParty(page)).toContainText('ミオ');
});

test('シナリオ選びと冒険者証', async ({ page }) => {
  await makeCharacter(page);
  // 酒場のトップは、行き先のカードの手札（#195）。パーティーの顔ぶれは、左端のカードを押すと開く（#197）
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
  // 掲示板のカードを押すと、依頼が白銀比のカードで並ぶ。依頼を押すと貼り紙に広がる
  await putPlace(page, '掲示板');
  await shot(page, 'home-board.png');
  await card(page, BARN).click();
  await expect(page.getByRole('dialog', { name: BARN })).toBeVisible();
  await shot(page, 'home-poster.png');
  // 題の下に依頼の種別のアイコン。利用素材は、ふだん閉じておき、いちばん下から開く（#185）
  await expect(page.locator('.poster-kind')).toContainText('討伐×ごっこ');
  // 人数・戦闘・長さを「項目：値」で並べる（#187）
  await expect(facts(page)).toHaveText('人数：1人戦闘：なし長さ：短め');
  // 開いている間は、後ろのページがスクロールしない（#187）
  await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
  await page.getByText('利用素材').click();
  await expect(page.locator('.credit-list')).toContainText('剣');
  await shot(page, 'home-poster-credits.png');
  // 受けられない依頼も、いちばん上から読める（ボタンの位置までスクロールして開かない。#185）
  await page.getByRole('button', { name: '掲示板に戻す' }).click();
  await page.getByRole('button', { name: /すべての貼り紙を見る/ }).click();
  await card(page, '古井戸の調査').click();
  await expect(page.getByRole('heading', { name: '古井戸の調査' })).toBeFocused();
  expect(await page.locator('.poster-body').evaluate((e) => e.scrollTop)).toBe(0);
  // 掲示板に戻すと閉じ、「酒場に戻る」のカードでトップへ
  await page.getByRole('button', { name: '掲示板に戻す' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
  await putPlace(page, BACK);
  await expect(page.getByRole('heading', { name: '冒険者の酒場' })).toBeVisible();
});

test('冒険者の名簿', async ({ page }) => {
  await makeCharacter(page);
  // 二人目の登録は、宿帳の「新しく登録」のカードから（#139・#195）
  await registerMio(page);
  // 二人目からは、生まれ → 職業のカードを2枚ずつ配られて、1枚ずつ選ぶ（#132）
  const dealt = dealtTo(page);
  await expect(dealt).toHaveCount(2);
  await shot(page, 'create-2-origin.png');
  await dealt.first().click();
  await expect(dealt.first()).toContainText('職業');
  await shot(page, 'create-3-job.png');
  await dealt.last().click();
  // 二人目は、空きがあるのでパーティーに入る（宿帳に戻る）。1人用の依頼は受けられなくなる（#147・#183）
  await expect(inParty(page)).toHaveCount(2);
  await shot(page, 'home-roster.png');
  // 登録を終えたあとの「戻る」は、1回で宿帳の前（酒場のトップ）へ
  await page.goBack();
  await expect(page.getByRole('heading', { name: '冒険者の酒場' })).toBeVisible();
  const accept = page.getByRole('button', { name: ACCEPT });
  await goInn(page, 'board');
  // ふだんは、受けられる依頼だけが出る。ボタンですべての貼り紙が出る（#185）
  await expect(card(page, BARN)).toHaveCount(0);
  await page.getByRole('button', { name: /すべての貼り紙を見る/ }).click();
  await shot(page, 'home-board-all.png');
  await expect(card(page, BARN).locator('.card-note')).toHaveText('1人用');
  // 準備中の依頼には、人数などの行を出さない（#187）
  await card(page, '古井戸の調査').click();
  await expect(page.locator('.poster-kind')).toContainText('調査×怪談');
  await expect(facts(page)).toHaveCount(0);
  await page.getByRole('button', { name: '掲示板に戻す' }).click();
  await card(page, BARN).click();
  await expect(accept).toBeDisabled();
  // 受けられないわけは短く。？を押すと案内が出る
  await page.getByText('人数が合わない？').click();
  await expect(page.getByText('宿帳で人数を合わせると受けられる')).toBeVisible();
  await shot(page, 'home-poster-unfit.png');
  await page.getByRole('button', { name: '掲示板に戻す' }).click();
  // 顔ぶれから、押した人の冒険者証が開く。ほかのページから戻ると、顔ぶれは閉じている（#197）
  await goInn(page, 'inn');
  await openLicense(page, 'ミオ');
  await expect(licenseHead(page)).toContainText('ミオ');
  await putPlace(page, BACK);
  await putPlace(page, '掲示板');
  await putPlace(page, BACK);
  await expect(stripOf(page)).toHaveCount(0);
  await goInn(page, 'board');
  // 控えの人も含めて、冒険者証は1人ずつ見る。その人だけを名簿から外せる（#195）
  await goInn(page, 'license');
  await mioIn(page, SWITCH).click();
  await shot(page, 'home-license-party.png');
  await expect(page.getByRole('button', { name: 'ミオを名簿から外す' })).toBeVisible();
  // スマホの「戻る」でも、前のページに戻れる
  await page.goBack();
  await expect(page.getByRole('heading', { name: '掲示板' })).toBeVisible();
  // 登録の途中で「戻る」を押すと、宿帳に戻る
  await goInn(page, 'ledger');
  await putPlace(page, '新しく登録');
  await expect(page.getByRole('heading', { name: BARN })).toBeVisible();
  await page.goBack();
  await expect(ledgerHead(page)).toBeVisible();
  // 名簿から外すのを取りやめたら、見ている人は替わらない
  await goInn(page, 'license');
  await mioIn(page, SWITCH).click();
  await page.getByRole('button', { name: 'ミオを名簿から外す' }).click();
  await expect(licenseHead(page)).toContainText('ミオ');
  // カードを押すと、パーティーから外せる。名簿とパーティーは読み込み直しても残る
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
  // 遊んでいる途中でも、冒険者証を開ける（#74）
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
  // 旅路ボード（#213）に、通った場所と出したカードが残る。いまの場所には駒がある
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
  // 文を直す・読み返す・気づき・やめるは、メニューにまとめる（#141）
  await page.getByRole('button', { name: 'メニュー' }).click();
  await shot(page, 'play-menu.png');
  await page.getByRole('button', { name: '文を直す' }).click();
  await shot(page, 'edit-text.png');
});

/** 直したあとのシーンの題（#168） */
const RETITLED = 'ギルドの受付（直した）';

/** 設定で GM モードを入れる（#168） */
async function gmOn(page: Page) {
  await page.goto('./#/settings');
  await page.getByRole('checkbox', { name: 'GM モード' }).check();
}

test('GM モードなら、遊びながらシーンを直す', async ({ page }) => {
  await gmOn(page);
  await makeCharacter(page);
  // 作る人には、長さにシーンの数も添える（#187）
  await goInn(page, 'board');
  await card(page, '冒険者試験').click();
  await expect(facts(page)).toContainText('長さ：短め（5シーン）');
  await page.getByRole('button', { name: '掲示板に戻す' }).click();
  await start(page, '冒険者試験');
  await page.getByRole('button', { name: 'メニュー' }).click();
  await page.getByRole('button', { name: 'シーンを直す' }).click();
  // いまのシーンの題を直すと、遊んでいる画面にもすぐ当たる（#168）
  await page.getByLabel('シーン名').fill(RETITLED);
  await shot(page, 'play-scene-edit.png');
  await page.getByRole('button', { name: 'メニュー' }).click();
  await page.getByRole('button', { name: 'シーンを直すのをやめる' }).click();
  await expect(page.locator('.play')).toContainText(RETITLED);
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
  // 速いリサの手番が来て、手札がリサの行動に替わる（#109）
  await shot(page, 'wolves-1-ally.png');
  await put(page, '狙い撃ち');
  // ギルの手番。かばうと、カードに「かばう」が付く
  await put(page, 'かばう');
  await shot(page, 'wolves-2-guard.png');
  // どう行動したかで見つかったカードが、結末に並ぶ（#201）
  await put(page, '逃げる');
  await expect(page.locator('.picks')).not.toContainText('踏ん張り');
  // 初めはすべて加える形で、要らないカードを外す（#220）
  await card(page, SCENT).click();
  await shot(page, 'wolves-3-growth.png');
  await page.getByRole('button', { name: ADD }).click();
  await expect(page.locator(TAKEN)).toContainText('デッキに入った');
  // 知らせを読み返しても、選び直せない
  await page.getByText('メニュー').click();
  await page.getByRole('button', { name: '読み返す' }).click();
  await readThrough(page);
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

/** 冒険者証の、冒険の記憶の並び（#205） */
const memories = (page: Page) => page.locator('.memory');

/** 下に固定した手札が揺れないように、いちばん上に戻してから撮る */
async function shotFromTop(page: Page, name: string) {
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await shot(page, name);
}

/** 狼退治を、いちばん早く逃げて終える */
async function fleeWolves(page: Page) {
  await put(page, '引き受ける');
  await put(page, '足跡を追う');
  await put(page, '逃げる');
}

/** 貼り紙の結末カード（#211） */
const posterEnd = (page: Page) => page.locator('.poster .end-card');
/** 手札の、いちばん左のカード */
const firstCard = (page: Page) => dockOf(page).locator('.slot button').first();

/** 出目をいつも同じにして、画面に until が出るまで、手番の人の最初の技を出す */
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
  // 読み込み直しても残り、旅路ボードと、加えたカード・加えなかったカードが見える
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
  const dealt = dealtTo(page);
  await dealt.first().click();
  await expect(dealt.first()).toContainText('職業');
  await dealt.first().click();
  await expect(inParty(page)).toHaveCount(2);
  await goInn(page, 'license');
  await expect(memories(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'リオを名簿から外す' }).click();
  await expect(licenseHead(page)).toContainText('ミオ');
  await expect(page.getByText('まだ無い')).toBeVisible();
});

test('命の危険がある依頼で倒れ、生死判定に失敗して「旅の終わり」へ移る', async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
  await makeCharacter(page);
  await asGm(page, async () => {
    await goInn(page, 'board');
    await card(page, WOLVES).click();
    await expect(page.getByText('命の危険あり')).toBeVisible();
    await shot(page, 'home-poster-deadly.png');
    await page.getByRole('button', { name: '掲示板に戻す' }).click();
  });
  await start(page, WOLVES);
  await put(page, '引き受ける');
  await put(page, '足跡を追う');
  // 出目をいつも1にして、倒れるまで手番の人の最初の技を出す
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
  // 名簿から抜け、宿帳の「旅の終わり」で、冒険者証と冒険の記憶を見られる
  await page.getByRole('button', { name: 'シナリオ選びへ' }).click();
  await expect(page.getByRole('heading', { name: '旅の終わり' })).toBeVisible();
  await page.reload();
  await expect(licenseHead(page)).toContainText('リオ');
  await expect(memories(page)).toHaveCount(1);
  await shotFromTop(page, 'fate-4-gone.png');
  // 新しい人を登録すると、宿帳から見に行ける
  await putPlace(page, '新しく登録');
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
  // 村長から鎖かたびらをもらう（袋に入る、#111）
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
  const dealt = dealtTo(page);
  await dealt.first().click();
  await dealt.last().click();
  // 設定でデバッグモードを入れておく（#165）
  await putPlace(page, BACK);
  await putPlace(page, '酒場を出る');
  await page.getByRole('link', { name: '設定' }).click();
  await page.getByRole('checkbox', { name: 'デバッグモード' }).check();
  // デバッグモードのときだけ、開発向けのページへのリンクが出る（#167）
  await expect(page.getByRole('link', { name: '検査の一覧' })).toBeVisible();
  await shot(page, 'settings-debug.png');
  await page.getByRole('link', { name: '遊ぶ' }).click();
  // 2〜4人のシナリオ（#152）。2人のパーティーで遊ぶ
  await start(page, ESCORT);
  await put(page, '護衛を引き受ける');
  // 誘うと、座りこむ剣士のカードが裏返ってカイになる（#216）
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
  // 全員の手札が1つにまとまり、カードに持ち主の名前が付く（#147）
  await shot(page, 'escort-1-party-hand.png');
  // 冒険者証は1人ずつ見て、顔のカードで切り替える（#195）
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
  await page.getByRole('button', { name: '物語' }).click();
  // 冒険者はみな戦い、だれの手番でも技を選ぶ（#147）
  await shot(page, 'escort-2-battle.png');
  // 戦闘中も、同じカードから顔ぶれを開ける（#197）
  await putPlace(page, PARTY);
  await shot(page, 'escort-2-party.png');
  // カードを選んでいるあいだは隠れ、戻すとまた出る
  await firstCard(page).click();
  await expect(stripOf(page)).toBeHidden();
  await page.getByRole('button', { name: '戻す', exact: true }).click();
  await expect(stripOf(page)).toBeVisible();
  // 出目をいつも6にして、勝つまで手番の人の最初の技を出す
  await fightOn(page, 0.99, '.end');
  // 勝ちの結末で、いっしょにいたカイが冒険者として酒場に登録される（#147）
  await expect(page.getByText('冒険者として酒場に登録された')).toBeVisible();
  // 誘ったときと縄を外したときに見つけた特徴が並び、デッキに加えるかを選ぶ（#161）
  await expect(page.locator(PICKS)).toHaveCount(2);
  // デバッグモードなら、旅路ボードの場所を押すと、どのカードで特徴が見つかったかが出る（#165）
  await page.getByRole('button', { name: '街道', exact: true }).click();
  await expect(page.locator(DETAIL)).toContainText('特徴：');
  await expect(page.locator(DETAIL)).toBeInViewport({ ratio: 1 });
  await page.locator(PICKS).first().click();
  await page.getByRole('button', { name: ADD }).first().click();
  await expect(page.locator(TAKEN)).toContainText('デッキに入った');
  await shot(page, 'escort-3-joined.png');
  // 依頼が終わる結末なので、もう受けられない（#211）
  await expect(page.locator('.end-gain')).toContainText('隣町');
  // 道の終わりにも置かれる（#213）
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
  await gmOn(page);
  await start(page, ESCORT);
  await readThrough(page);
  await put(page, '護衛を引き受ける');
  await put(page, 'いっしょに行こうと誘う');
  await put(page, 'カイに先を行かせる');
  await put(page, '駆け抜ける');
  await fightOn(page, 0.99, '.end');
  await expect(page.getByRole('button', { name: AGAIN })).toBeVisible();
  await expect(page.locator('.end-gain')).toHaveCount(0);
  // 判定をしたカードには、成功か失敗の印が付く
  await expect(page.locator('.trail').getByTitle(/^(成功|失敗)$/)).not.toHaveCount(0);
  await expect(page.getByText('冒険者として酒場に登録された')).toHaveCount(0);
});

/** 窓を閉じるボタン */
const CLOSE = '閉じる';
/** 「シナリオ編集」のボードに並ぶ、シーンカード（#237）。上から話の順 */
const scenes = (page: Page) => page.locator('.scene-card');

test('書くで、冒険者試験のシーンを部品のフォームで直す', async ({ page }) => {
  // 「シナリオ編集」は、設定で GM モードを入れたときだけナビに出る（#168）
  await page.goto('./#/settings');
  await expect(page.getByRole('link', { name: 'シナリオ編集' })).toHaveCount(0);
  // 説明は「？」を押すと開き、もう一度押すと閉じる（#241）
  const help = page.getByText('シナリオを書く人向けの道具を出す');
  await expect(help).toBeHidden();
  await page.getByRole('button', { name: 'GM モードの助け' }).click();
  await expect(help).toBeVisible();
  await page.getByRole('button', { name: 'GM モードの助け' }).click();
  await expect(help).toBeHidden();
  await gmOn(page);
  await page.getByRole('link', { name: 'シナリオ編集' }).click();
  await card(page, '冒険者試験').click();
  await shot(page, 'write-1-board.png');
  // 雰囲気を足すと見出しの直しになり、元に戻すと直しなしに戻る（#187）
  await page.getByLabel('雰囲気3').fill('緊迫');
  await expect(page.getByRole('button', { name: '見出しの直しを PR にする' })).toBeEnabled();
  await page.getByLabel('雰囲気3').fill('');
  await expect(page.getByRole('button', { name: /の直しを PR にする/ })).toBeDisabled();
  // シーンの題を直すと、直したシーンに印が付き、PR にできるようになる（#168）
  // ボードのカードを押すと、そのシーンを直す窓が開き、閉じてもボードは動かない（#237）
  const scene = scenes(page).nth(1);
  await scene.scrollIntoViewIfNeeded();
  const spot = await scene.boundingBox();
  await scene.click();
  await page.getByLabel('シーン名', { exact: true }).fill(RETITLED);
  await page.getByLabel(/^シーンの目的（/).fill('荷を運びきる');
  await page.getByLabel('シーンの種別').selectOption('障害');
  // フェイズは、ふだんは自動。選べばそちらを優先する（#243）
  const phase = page.getByLabel('フェイズ');
  await expect(phase.locator('option:checked')).toHaveText('ミドル（自動）');
  await phase.selectOption('クライマックス');
  await expect(page).toHaveScreenshot('write-1-scene.png');
  // 登場するものを選ぶと、ボードのカードにアイコンが並ぶ。外せば消える（#232）
  const cast = page.getByRole('group', { name: '登場するもの' });
  const goose = cast.getByRole('button', { name: 'ガチョウの母さん' });
  await cast.getByRole('button', { name: TOTO }).click();
  await goose.click();
  await expect(goose).toHaveAttribute(PRESSED, 'true');
  await expect(page).toHaveScreenshot('write-1-cast.png');
  await goose.click();
  await page.getByRole('button', { name: CLOSE }).click();
  await expect(scene).toContainText(/障害.*直した.*荷を運びきる/);
  await expect(scene.getByRole('img')).toHaveCount(1);
  await expect(scene.getByAltText(TOTO)).toBeVisible();
  expect((await scene.boundingBox())?.x).toBe(spot?.x);
  await expect(page.getByRole('heading', { name: 'クライマックス' })).toBeVisible();
  await expect(page.getByRole('button', { name: '1シーンの直しを PR にする' })).toBeEnabled();
  await scenes(page).first().click();
  // 行動カードを足すと、空のカードのフォームが増える
  const names = page.getByLabel('カード名');
  const before = await names.count();
  await page.getByRole('button', { name: '行動カードを足す' }).click();
  await expect(names).toHaveCount(before + 1);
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
  // 配るカードは、区分・持ち主・カードの欄で直す（#168）
  await scenes(page).filter({ hasText: '面接' }).first().click();
  await expect(page.getByLabel('カードの持ち主').first()).toHaveValue('mina');
  // 戦闘の敵を複製すると、同じ敵が1体増える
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

/** 図で選んだカードの、短い説明 */
const PEEK = '.world-peek';
/** 世界観カードの窓を開くボタン */
const MORE = 'くわしく';
/** 世界観カードの図の、つながりのことば */
const WORLD_LINK = '.world-link';
/** 世界観カードの図の、カード */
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
  // タグで目立たせる
  await page.getByRole('button', { name: '冒険者ギルド', exact: true }).click();
  await expect(page.locator('.world-node:not(.dim)')).toHaveCount(2);
  // カードを押しても画面は動かず、短い説明が浮かぶ
  const y = await page.evaluate(() => window.scrollY);
  await worldNode(page, 'ガチョウ').dispatchEvent('click');
  await expect(page.locator(PEEK)).toContainText('庭でひなを育てている');
  await expect(page).toHaveScreenshot('world-2-peek.png');
  // 「くわしく」で、つながりと、出てくる話が見える。つながりから、相手のカードへ移れる
  await page.getByRole('button', { name: MORE }).click();
  const detail = page.locator('.world-detail');
  await detail.getByRole('button', { name: 'ネル' }).click();
  await expect(detail).toContainText('納屋裏の冒険者ギルド（樽の受付・報告・依頼達成）');
  await detail.getByRole('button', { name: TOTO }).click();
  await expect(detail.getByRole('heading')).toHaveText(TOTO);
  // 閉じると、図の見ていた位置のまま、カードも選ばれたまま。もう一度押すと、やめる
  await page.getByRole('button', { name: CLOSE }).click();
  await expect(detail).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(y);
  await expect(worldNode(page, TOTO)).toHaveAttribute(PRESSED, 'true');
  await worldNode(page, TOTO).click();
  await expect(page.locator(PEEK)).toHaveCount(0);
  // 低い画面で、下に出すとカードを隠すときは、上に出す。× でもやめられる
  await page.setViewportSize({ width: 390, height: 664 });
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await worldNode(page, TOTO).dispatchEvent('click');
  await expect(page.locator(`${PEEK}.high`)).toBeVisible();
  await page.getByRole('button', { name: '選ぶのをやめる' }).click();
  await expect(page.locator(PEEK)).toHaveCount(0);
  await expect(page.locator('.world-node.dim')).toHaveCount(0);
});

test('世界観カードを、図の画面から直す（#225）', async ({ page }) => {
  await gmOn(page);
  await page.goto('./#/world');
  await page.getByRole('button', { name: 'つながり', exact: true }).click();
  const node = (name: string) => worldNode(page, name);
  await page.getByRole('button', { name: 'カードを足す' }).click();
  await page.getByLabel('名前').fill('水車小屋');
  await expect(node('水車小屋')).toBeVisible();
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
  await node('ネル').click();
  await page.getByRole('button', { name: MORE }).click();
  await edit.click();
  await expect(page.getByRole('button', { name: 'このカードを消す' })).toBeDisabled();
  await page.getByRole('button', { name: '直し終える' }).click();
  await page.getByRole('button', { name: CLOSE }).click();
  await node('水車小屋').click();
  await page.getByRole('button', { name: MORE }).click();
  await edit.click();
  page.once('dialog', (d) => {
    expect(d.message()).toContain('つながり1本も');
    void d.accept();
  });
  await page.getByRole('button', { name: 'このカードを消す' }).click();
  await expect(node('水車小屋')).toHaveCount(0);
  await expect(pr).toHaveCount(0);
});

test('世界観カードを、カードプールとして見る（#228）', async ({ page }) => {
  await gmOn(page);
  await page.goto('./#/world');
  const cards = page.locator('.world-pool .card');
  await expect(cards).toHaveCount(8);
  await shotFromTop(page, 'world-4-pool.png');
  // 種類とシナリオを重ねて絞る。シナリオで絞ると、出るシーンが見える
  await page.getByRole('button', { name: 'NPC', exact: true }).click();
  await expect(cards).toHaveCount(3);
  const story = page.getByLabel('シナリオ');
  await story.selectOption('納屋裏の冒険者ギルド');
  await expect(cards.filter({ hasText: 'ネル' })).toContainText('樽の受付・報告・依頼達成');
  await shotFromTop(page, 'world-5-story.png');
  await story.selectOption('まだどの話にも出ていない');
  await expect(cards.filter({ hasText: 'ネル' })).toHaveCount(0);
  await story.selectOption('すべてのシナリオ');
  await page.getByRole('button', { name: 'NPC', exact: true }).click();
  // 押すと、窓が重なって詳しく見える。閉じると、見ていた位置のまま
  await cards.filter({ hasText: 'ギルドのある街' }).scrollIntoViewIfNeeded();
  const at = await page.evaluate(() => window.scrollY);
  // click() は押す前に自分で動かすので、押すことだけを送る
  await cards.filter({ hasText: TOTO }).dispatchEvent('click');
  const modal = page.getByRole('dialog');
  await expect(modal).toContainText('友だち');
  await expect(modal.locator('.world-art')).toBeVisible();
  await modal.getByText('利用素材').click();
  await expect(modal).toContainText('人の影絵');
  await page.getByRole('button', { name: CLOSE }).click();
  await expect(modal).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(at);
  // 窓の中で直せる。ロケーションには、決まったタグを押して付けられる
  await page.getByRole('button', { name: 'カードを足す' }).click();
  await modal.getByRole('button', { name: '建物' }).click();
  await expect(modal.getByLabel(/^タグ/)).toHaveValue('建物');
  // NPC だけに、欲しいものを書ける。詳しい窓で読める（#239）
  const want = modal.getByLabel('欲しいもの');
  await expect(want).toHaveCount(0);
  await modal.getByLabel('種類').selectOption('NPC');
  await want.fill('静かな寝床');
  await modal.getByRole('button', { name: '直し終える' }).click();
  await expect(modal).toContainText('欲しいもの：静かな寝床');
  await expect(page).toHaveScreenshot('world-6-want.png');
  await modal.getByRole('button', { name: 'このカードを直す' }).click();
  await want.fill('');
  // 種類は4つから選べる
  await modal.getByLabel('種類').selectOption('情報');
  await expect(page.locator('.world-pool .card.info')).toHaveCount(1);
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
