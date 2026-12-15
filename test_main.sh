#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
rm -rf out
mkdir -p out
MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
test -s out/summary.json
test -s out/summary.txt
grep -q "2132645846919549331" out/summary.json
grep -q "2132828474012303457" out/summary.json
grep -q "2132828885217943725" out/summary.json
grep -q "2132829289758298168" out/summary.json
grep -q "makefun-stadium-biscuit-onion" out/summary.json
echo "ALL TESTS PASS"
