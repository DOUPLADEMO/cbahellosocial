#!/usr/bin/env bash
# Titkosít, majd a site/ mappát a gh-pages ágra teszi (csak ez kerül ki a webre).
# Használat: HS_KEY_B64='...' ./tools/deploy.sh   (kulcs: Supabase SQL: select key_b64 from hs_content_key;)
set -euo pipefail
cd "$(dirname "$0")/.."
: "${HS_KEY_B64:?Add meg: HS_KEY_B64='...' ./tools/deploy.sh}"
node tools/build.mjs
git add site && git commit -m "Build: titkosított tartalom frissítése" || true
git push origin main
REMOTE=$(git remote get-url origin)
tmp=$(mktemp -d)
cp -R site/. "$tmp/"
cd "$tmp"
git init -q -b gh-pages
git add -A
git commit -qm "Deploy $(date -u +%Y-%m-%dT%H:%MZ)"
git push -f "$REMOTE" gh-pages
rm -rf "$tmp"
echo "Kint: https://cbahellosocial.douplademo.com"
