import { expect, test, type Page } from '@playwright/test';
import {
  PRESSED,
  shot,
  card,
  skip,
  put,
  MESSAGE,
  readThrough,
  goBarn,
  setGm,
  dockOf,
  licenseHead,
  openLicense,
  partyBar,
  SWITCH,
  mioIn,
  putPlace,
  GO_DESK,
  greet,
  answerHome,
  PICKS,
  EDIT_SCENE,
  STOP_EDIT,
  openMenu,
  openStory,
  BARN,
  PUT_BACK,
  HOME,
  ACCEPT,
  AGAIN,
  TODAY,
  registerMio,
  memories,
  shotView,
} from './steps.ts';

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
  await shotView(page, 'rain-3-paced-edit.png');
  await paced.uncheck();
  await openMenu(page, STOP_EDIT);
  await readThrough(page);
  await expect(page.locator('.play .talk')).toContainText('これで終わり');
  await expect(dockOf(page)).toBeVisible();
  await openMenu(page, EDIT_SCENE);
  await paced.check();
  await openMenu(page, STOP_EDIT);
  await expect(page.locator('.play .talk p').last()).toContainText('王さまがふるえるたびに');
  await expect(dockOf(page)).toBeVisible();
  await shot(page, 'rain-2-situation.png');
  await openMenu(page, '読み返す');
  // 最初のシーンからの文が全部あり、いちばん新しい所が見えている（#330）
  await expect(page.locator('.log')).toContainText('ネルは、もう受付に立っている');
  await expect(page.locator('.log')).toContainText('パンの耳を、戸口の外へ');
  await expect(page.locator('.log p').last()).toBeInViewport();
  await shotView(page, 'rain-2-log.png');
  await openStory(page);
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
  await expect(page.locator('.play')).toContainText('きみの冒険者証を裏返して');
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
  // GM モードでなければ、酒場の URL を開いても納屋裏が出る。冒険者の酒場は、どの画面にも出ない（#265）。ベルハイムの酒場の人は出てよい（#429）
  await page.goto('./#/ledger');
  await expect(page.getByRole('heading', { name: HOME })).toBeVisible();
  await page.goto('./#/rules');
  await expect(page.getByRole('heading', { name: 'ルール', exact: true })).toBeVisible();
  await expect(page.getByText('冒険者の酒場')).toHaveCount(0);
  // 酒場で作った冒険者は名簿に残り、納屋裏には子供だけが並ぶ
  await registerMio(page);
  await expect(page.locator('.roster .card')).toHaveCount(3);
  await goBarn(page);
  await expect(page.locator(SWITCH).getByRole('button')).toHaveCount(2);
});

test('おうちを聞く画面でブラウザの「戻る」を押すと、受付から戻る（#319・#380）', async ({
  page,
}) => {
  await page.goto('./');
  await card(page, HOME).click();
  await card(page, GO_DESK).click();
  await page.getByRole('textbox').fill('リオ');
  await card(page, '名乗る').click();
  // 幅も高さも小さいスマホでも、聞かれていることとカードがいっしょに見える
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(page.getByText('おうちは、どこですか？')).toBeInViewport({ ratio: 1 });
  await shot(page, 'create-3-birth-320.png');
  await page.goBack();
  await expect(card(page, HOME)).toBeVisible();
  await expect(page.locator('.tabbar')).toBeVisible();
});

const posterEnd = (page: Page) => page.locator('.poster .end-card');

test('リンクを開くと、その話だけを遊べ、名簿には残らない（#368）', async ({ page }) => {
  await goBarn(page);
  await setGm(page, true);
  await page.goto('./#/rules');
  await expect(page.getByRole('heading', { name: 'GM 向け：したいことから引く' })).toBeVisible();
  await page.getByRole('button', { name: '目次' }).click();
  await page.getByRole('button', { name: '裏側を見たい' }).click();
  await expect(page.getByRole('heading', { name: '裏側を見たい' })).toBeInViewport();
  await page.getByRole('link', { name: '雨あがりのポヨ' }).click();
  await setGm(page, false);
  await page.reload();
  await expect(page.getByRole('heading', { name: '雨あがりのポヨ' })).toBeVisible();
  await answerHome(page);
  await expect(page.locator('.play-head')).toContainText('雨あがりのポヨ');
  page.on('dialog', (d) => void d.accept());
  await openMenu(page, 'やめる');
  await answerHome(page);
  await expect(page.locator('.play')).toBeVisible();
  await goBarn(page);
  await expect(page.getByRole('button', { name: GO_DESK })).toBeVisible();
  await page.goto('./#/rules');
  await expect(page.getByText('したいことから引く')).toHaveCount(0);
});

test('4話目で選んだ特徴のカードは、聞かれずにデッキへ入る（#372）', async ({ page }) => {
  await page.goto('./#/try/guest');
  await answerHome(page);
  for (const name of ['「見に行こう」とさそう', '食べおわるのを待つ', '狼をどうするのか聞く']) {
    await put(page, name);
    await readThrough(page);
  }
  await put(page, '石垣に目印を結ぶ');
  await readThrough(page);
  await put(page, '帰る時間を決める');
  await readThrough(page);
  await expect(card(page, '負けずぎらい')).toBeVisible();
  await expect(card(page, 'おっとり')).toHaveCount(0);
  await put(page, 'こわがり');
  await readThrough(page);
  const given = page.getByRole('region', { name: 'リオがもらったカード' });
  await expect(given).toContainText('こわがり');
  await expect(given.getByRole('button')).toHaveCount(0);
  await page.getByRole('button', { name: '過去ログ' }).click();
  await expect(page.locator('.play')).toContainText('リオさんは、ちゃんと、たしかめる人です');
});

test('5話目を終えると、二つ名が付き、どの冒険者証にも出る（#378）', async ({ page }) => {
  const epithet = page.locator('.license-epithet');
  await page.goto('./#/try/last');
  await answerHome(page);
  // HP を使わない話では、名前だけを並べる。もらったカードは、文で伝える（#385）
  await expect(partyBar(page)).toHaveText('リオ');
  await expect(page.locator('.play')).not.toContainText('持っているカード');
  await put(page, '白紙を読みあげる');
  await readThrough(page);
  // 告げられるまでは、出さない
  await openLicense(page, 'リオ');
  await expect(licenseHead(page)).toBeVisible();
  await expect(epithet).toHaveCount(0);
  await putPlace(page, '手札に戻る');
  for (const name of ['坂の下へ先まわりする', '「ギルドは つづく」と書く']) {
    await put(page, name);
    await readThrough(page);
  }
  await expect(page.locator('.play')).toContainText('二つ名をおくります。——『やさしい語り部』');
  await expect(partyBar(page)).toHaveCount(0);
  const keepsakes = [
    {
      id: 'last-blank',
      name: 'ひみつの依頼',
      text: '白紙の依頼書を、ひみつの依頼だと読みあげた。',
    },
  ];
  await page.evaluate((k) => {
    const rio = { name: 'リオ', birth: 'born-farmer', keepsakes: k };
    localStorage.setItem('cartagraph.roster', JSON.stringify({ list: [rio], party: [0] }));
  }, keepsakes);
  await setGm(page, true);
  await goBarn(page, '/license');
  await page.reload();
  await expect(epithet).toHaveText('やさしい語り部');
  await shot(page, 'barn-license-epithet.png');
  await goBarn(page);
  await card(page, BARN).click();
  await page.getByRole('button', { name: ACCEPT }).click();
  await readThrough(page);
  await openLicense(page, 'リオ');
  await expect(epithet).toHaveText('やさしい語り部');
});
