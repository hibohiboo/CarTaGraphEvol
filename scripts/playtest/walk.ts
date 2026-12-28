import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, devices, type Page } from '@playwright/test';
import { createServer } from 'vite';
import { noteOf, type Seen } from './note.ts';

/** 使い方は .claude/skills/playtest/SKILL.md */

const WAIT = 5000;
const BACK = 'ほかのカードに戻る';
const HAND = '.hand-dock .rail-cards .card-name';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    story: { type: 'string', default: '納屋裏の冒険者ギルド' },
    birth: { type: 'string', default: '農家の生まれ' },
    out: { type: 'string' },
  },
});

async function readMessages(page: Page): Promise<string[]> {
  const window = page.locator('button.message');
  const read: string[] = [];
  while ((await window.count()) > 0 && read.length < 50) {
    read.push((await window.innerText()).replace(/\s*[▼■]\s*$/, ''));
    await window.click();
  }
  return read;
}

const cardOf = (page: Page, name: string) =>
  page.locator('.hand-dock button.card').filter({ has: page.getByText(name, { exact: true }) });

async function putCard(page: Page, name: string): Promise<void> {
  const card = cardOf(page, name);
  const back = page.getByRole('button', { name: BACK });
  if ((await card.count()) === 0 && (await back.count()) > 0) await back.click();
  await card.first().click();
  await page.getByRole('button', { name: /を出す$/ }).click();
}

async function look(page: Page, errors: string[]): Promise<Seen> {
  const messages = await readMessages(page);
  const text = await page.locator('.play').innerText();
  const dock = await page.locator('.hand-dock').allInnerTexts();
  const inDock = new Set(dock.flatMap((t) => t.split('\n')));
  return {
    title: await page.locator('.play :is(h1, h2, h3)').first().innerText(),
    messages,
    // 1文字の行は、カードの種類の印
    lines: text.split('\n').filter((l) => l.trim().length > 1 && !inDock.has(l)),
    cards: await page.locator(HAND).allInnerTexts(),
    narrowed: (await page.getByRole('button', { name: BACK }).count()) > 0,
    errors: errors.splice(0),
  };
}

/** GM モードにして、前の話を終えていなくても受けられるようにする */
async function begin(page: Page, url: string): Promise<void> {
  await page.goto(`${url}#/barn`);
  await page.getByRole('button', { name: '受付へ行く' }).click();
  await page.getByRole('textbox').fill('リオ');
  await page.getByRole('button', { name: '名乗る' }).click();
  await page.getByRole('button', { name: new RegExp(values.birth) }).click();
  await page.getByRole('button', { name: /を出す$/ }).click();
  await page.getByRole('button', { name: 'かいてもらう' }).click();
  await page.locator('.play').waitFor();
  await page.evaluate("localStorage.setItem('cartagraph.gm', 'on')");
  await page.goto('about:blank');
  await page.goto(`${url}#/barn`);
  await page.getByRole('button', { name: new RegExp(values.story) }).click();
  await page.getByRole('button', { name: 'この依頼を受ける' }).click();
  await page.locator('.play').waitFor();
}

async function walk(page: Page, url: string): Promise<void> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    // 通信の失敗は、どの URL かが分からないので、下で拾う
    if (m.type() === 'error' && !m.text().startsWith('Failed to load')) errors.push(m.text());
  });
  page.on('requestfailed', (r) => errors.push(`通信の失敗：${r.url()}`));
  page.on('response', (r) => {
    const icon = r.url().endsWith('/favicon.ico');
    if (r.status() >= 400 && !icon) errors.push(`通信の失敗 ${String(r.status())}：${r.url()}`);
  });
  await begin(page, url);
  let before: Seen | undefined;
  for (const [i, name] of ['始まり', ...positionals].entries()) {
    try {
      if (i > 0) await putCard(page, name);
    } catch {
      throw new Error(`「${name}」を出せない。出せるカード：${before?.cards.join('・') ?? ''}`);
    }
    const now = await look(page, errors);
    console.log(noteOf(name, now, before));
    before = now;
    if (values.out !== undefined)
      await page.screenshot({ path: join(values.out, `${String(i)}-${name}.png`), fullPage: true });
  }
}

const server = await createServer({
  root: 'apps/web',
  configFile: 'apps/web/vite.config.ts',
  logLevel: 'error',
  server: { port: 0 },
});
await server.listen();
const path = process.env.PW_CHROMIUM;
const browser = await chromium.launch(path === undefined ? {} : { executablePath: path });
try {
  if (values.out !== undefined) mkdirSync(values.out, { recursive: true });
  const { defaultBrowserType: _, ...phone } = devices['iPhone 13'];
  const page = await browser.newPage(phone);
  page.setDefaultTimeout(WAIT);
  await walk(page, server.resolvedUrls?.local[0] ?? '');
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
