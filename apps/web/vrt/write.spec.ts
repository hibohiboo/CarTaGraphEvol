import { expect, test, type Page } from '@playwright/test';
import { TOTO, PRESSED, shot, card, RETITLED, gmOn, CLOSE, shotView } from './steps.ts';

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
  await shotView(page, 'write-1-scene.png');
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
  await shotView(page, 'write-1-cast.png');
  await goose.click();
  // 選んだ NPC の見た目と癖が、描写を書く手がかりに出る（#303）
  const looks = page.locator('.cast-looks');
  await expect(looks).toContainText('麦わら色の短い髪');
  await expect(looks).not.toContainText('ネル');
  await looks.scrollIntoViewIfNeeded();
  await shotView(page, 'write-1-looks.png');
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

test('GM向けのタブで、概要と背景を読んで直す。遊ぶ画面には出ない（#431）', async ({ page }) => {
  await gmOn(page);
  await page.goto('./#/write');
  await card(page, '鐘の下亭の地下室').click();
  await page.getByRole('button', { name: 'GM向け', exact: true }).click();
  const background = page.getByLabel(/^シナリオ背景/);
  await expect(page.getByLabel(/^概要/)).toHaveValue(/貼り紙を受けて/);
  await expect(background).toHaveValue(/大ねずみ/);
  await shot(page, 'write-6-gm.png');
  const written = await background.inputValue();
  await background.fill(`${written}\n猫の名前は決めていない`);
  await expect(page.getByRole('button', { name: 'GM向けの直しを PR にする' })).toBeEnabled();
  await background.fill(written);
  await expect(page.getByRole('button', { name: /の直しを PR にする/ })).toBeDisabled();
  await page.goto('./#/bell');
  await card(page, '鐘の下亭の地下室').click();
  await expect(page.getByText('貼り紙を受けて')).toHaveCount(0);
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
  await shotView(page, 'write-3-battle.png');
});
