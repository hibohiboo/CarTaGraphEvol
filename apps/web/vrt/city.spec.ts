import { expect, test, type Page } from '@playwright/test';
import {
  ACCEPT,
  card,
  fightOn,
  fightWithArts,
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
const bar = (page: Page) => page.locator('.party-bar');
const GOOD_END = '全員が、経験点を4もらった';
const TAKE = '手に入れる';
const LEVEL_UP = 'レベルアップ';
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
  await expect(page.locator('.end')).toContainText('全員が、経験点を3もらった');
  // 結末では、上げられる人だけを知らせる（#454）
  await expect(page.locator('.ready-names')).toContainText('ガレス・セナ・ニコ・イリス');
  await expect(page.getByRole('button', { name: TAKE })).toHaveCount(0);
  await shot(page, 'city-growth.png');
  await page.getByRole('button', { name: 'シナリオ選びへ' }).click();
  await shot(page, 'city-ready.png');
  await putPlace(page, LEVEL_UP);
  const level = page.locator('.level-up');
  const take = page.getByRole('button', { name: TAKE });
  await expect(level).toContainText('筋力＋1・HP＋2');
  await shot(page, 'city-level.png');
  // 上げずに、次の人へ進める。選ぶまで、手に入らない
  await putPlace(page, '次はセナ');
  await expect(take).toBeDisabled();
  await card(page, '渾身の一撃').click();
  await shot(page, 'city-level-pick.png');
  await take.click();
  await expect(level).toContainText('レベル 2');
  await expect(level).not.toContainText('引きつけ');
  await shot(page, 'city-level-up.png');
  // 途中で閉じても、上げていない人だけが残る
  await putPlace(page, '街に戻る');
  await page.reload();
  await expect(page.locator('.ready-names')).toContainText('ガレス・ニコ・イリス');
  await putPlace(page, LEVEL_UP);
  await putPlace(page, '次はニコ');
  await expect(level).toContainText('鎧はずし');
  await putPlace(page, '次はイリス');
  // 飛ばしたガレスに、ひと回りして戻れる
  await putPlace(page, '次はガレス');
  await card(page, '鍛えた体').click();
  await take.click();
  await putPlace(page, '街に戻る');
  await card(page, 'ガレス').click();
  await expect(page.locator('.license')).toContainText('筋力 7');
  await putPlace(page, '街に戻る');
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

const TALK = '旦那さまに、話してみよう';

test('閉門の鐘を、二手に分かれて、結末まで遊ぶ（#432）', async ({ page }) => {
  await page.goto('./#/bell');
  await setGm(page, true);
  await card(page, '閉門の鐘').click();
  await page.getByRole('button', { name: ACCEPT }).click();
  await readThrough(page);
  await put(page, '引き受ける');
  await shotView(page, 'city-manor.png');
  await put(page, '小声で、母親のことを伝える');
  await card(page, 'セナ').click();
  await card(page, 'イリス').click();
  await page.getByRole('button', { name: 'この組で分かれる' }).click();
  await readThrough(page);
  await expect(card(page, '棚のほこりを見る')).toHaveCount(0);
  await put(page, '執事に、もう一度たずねる');
  await put(page, '顔なじみに聞く');
  await put(page, '井戸の字を読む');
  await expect(card(page, '母親の手をにぎる')).toHaveCount(0);
  await put(page, 'リタが、どこから来るのか聞く');
  await expect(awayOf(page)).toHaveCount(0);
  await shotView(page, 'city-canal.png');
  // ガレスだけが、かまれて HP を減らす（#443）
  await put(page, 'ガレスが、小舟まで突っこむ');
  await fightOn(page, 0.99, `text=${TALK}`);
  await put(page, TALK);
  await expect(page.locator('.end')).toContainText(GOOD_END);
  await shot(page, 'city-honest.png');
});

test('夜の渡し屋を、二手に分かれて、結末まで遊ぶ（#447）', async ({ page }) => {
  await page.goto('./#/bell');
  await setGm(page, true);
  await card(page, '夜の渡し屋').click();
  await page.getByRole('button', { name: ACCEPT }).click();
  await readThrough(page);
  await put(page, '引き受ける');
  await put(page, 'においをかいでみる');
  await shotView(page, 'city-ferry.png');
  await put(page, 'この大ねずみは、引き受けると言う');
  await card(page, 'ガレス').click();
  await card(page, 'セナ').click();
  await page.getByRole('button', { name: 'この組で分かれる' }).click();
  await readThrough(page);
  await expect(card(page, 'イリスが、火を小さくともす')).toHaveCount(0);
  await put(page, 'ガレスが、一人で綱を引く');
  await expect(card(page, 'ガレスが、輪を回す')).toHaveCount(0);
  await put(page, 'ランプの油を、さす');
  await expect(awayOf(page)).toHaveCount(0);
  await put(page, 'セナが、ぬしの前で名のる');
  // 体当たりを受けるのはセナだけ。水門の中には、ぬしと1匹しか残らない
  await expect(bar(page)).toContainText('HP 4／6');
  await expect(bar(page)).toContainText('HP 7／7');
  await expect(page.locator('main')).toContainText('大ねずみA');
  await expect(page.locator('main')).not.toContainText('大ねずみB');
  const tell = 'いっしょに、衛士に話そう';
  await fightWithArts(page, `text=${tell}`);
  await put(page, tell);
  await expect(page.locator('.end')).toContainText(GOOD_END);
  await shot(page, 'city-gate-morning.png');
});

async function toPlan(page: Page) {
  await page.goto('./#/bell');
  await setGm(page, true);
  await card(page, '門を開ける人').click();
  await page.getByRole('button', { name: ACCEPT }).click();
  await readThrough(page);
  await put(page, '引き受ける');
  await put(page, '砂時計を、調べさせてもらう');
  await put(page, '二つ同時に、ひっくり返す');
}

test('門を開ける人を、早い鐘で待ちぶせて、結末まで遊ぶ（#450）', async ({ page }) => {
  await toPlan(page);
  await put(page, 'わざと、早く鳴らそう');
  // ぶつかられるのはセナだけ。棒の男は、馬を追っていなくなる
  await put(page, 'セナが、正面で名のる');
  await expect(bar(page)).toContainText('HP 4／6');
  await expect(page.locator('main')).toContainText('大男');
  await expect(page.locator('main')).not.toContainText('棒の男');
  const door = '夜も通れる、くぐり戸がほしい';
  await fightWithArts(page, `text=${door}`);
  await put(page, door);
  await expect(page.locator('.end')).toContainText(GOOD_END);
  await shot(page, 'city-small-door.png');
});

test('門を開ける人を、正しい時刻の鐘で、荷車を探して遊ぶ（#450）', async ({ page }) => {
  await toPlan(page);
  await shotView(page, 'city-plan.png');
  await put(page, '正しい時刻に鳴らそう');
  await put(page, 'ガレスが、道をふさぐ');
  await expect(bar(page)).toContainText('HP 5／7');
  await expect(page.locator('main')).toContainText('大男');
  await expect(page.locator('main')).not.toContainText('棒の男');
  const late = '門を閉めるのを、おそくしてほしい';
  await fightWithArts(page, `text=${late}`);
  await put(page, late);
  await expect(page.locator('.end')).toContainText(GOOD_END);
  await shot(page, 'city-late-bell.png');
});

test('戦闘だけを、レベルと技を選んで試し、選ぶ画面に戻る（#460）', async ({ page }) => {
  const [lure, sweep] = [card(page, '引きつけ'), card(page, 'なぎ払い')];
  const on = 'aria-pressed';
  await page.goto('./#/battle');
  await page
    .getByRole('button', { name: /白い背のぬし/ })
    .first()
    .click();
  await page.getByRole('button', { name: '3', exact: true }).click();
  await lure.click();
  await shot(page, 'city-arena.png');
  await page.getByRole('button', { name: '戦う' }).click();
  await readThrough(page);
  await fightWithArts(page, '.end');
  await page.getByRole('button', { name: '最初の画面へ' }).click();
  await expect(lure).toHaveAttribute(on, 'true');
  // 「なぎ払い」だけを選び直しても、前に選んだ技は残る
  await sweep.click();
  await expect(sweep).toHaveAttribute(on, 'false');
  await expect(lure).toHaveAttribute(on, 'true');
});
