#!/usr/bin/env bash
# 画面の画像をまとめて撮る（#179）。VRT（apps/web/vrt/）の画面を、比べずに撮り直して、出力先に集める。
# 使い方：リポジトリの根から .claude/skills/playtest/shots.sh [出力先] [-g テストの名前の一部]
# 手元のブラウザの場所は、PW_CHROMIUM で渡す（apps/web/playwright.config.ts）。
# 撮った画像は VRT の基準にはしない（基準は CI のコンテナで撮る）。撮り終えたら、作業の画像は消す。
set -euo pipefail
out="${1:-${TMPDIR:-/tmp}/playtest-shots}"
shift || true
root="$(git rev-parse --show-toplevel)"
cd "$root/apps/web"
rm -rf vrt/__screenshots__ test-results
npx playwright test --update-snapshots=all --reporter=line "$@" || echo "（落ちたテストがある。撮れた画像だけを集める）"
rm -rf "$out"
mkdir -p "$out"
cp vrt/__screenshots__/*.png "$out"/ 2>/dev/null || true
rm -rf vrt/__screenshots__ test-results
echo "撮った画像：$out"
ls -1 "$out"
