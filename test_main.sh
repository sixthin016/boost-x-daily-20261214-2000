#!/usr/bin/env bash
# Local gate for the Boost X 20261214 entry: run main.ts the way the
# grader does and check the outputs byte for byte.
set -u
cd "$(dirname "$0")"
NODE="${NODE:-node}"
pass=0
fail=0
check() {
  if [ "$1" -eq 0 ]; then pass=$((pass + 1)); else fail=$((fail + 1)); echo "FAIL: $2"; fi
}

rm -rf out
mkdir -p out
MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out "$NODE" main.ts
check $? "grader-style run exits 0"
cmp -s POSTS.json out/POSTS.json
check $? "out/POSTS.json is a byte copy"
[ -f out/summary.json ]
check $? "summary.json written"
grep -q '"post_count": 4' out/summary.json
check $? "summary counts 4 posts"
grep -q '"account": "srjdnn16"' out/summary.json
check $? "summary names the account"
grep -q 'boost-x-daily-20261214-2000' out/summary.json
check $? "summary names the competition"

# Determinism: a second run writes identical bytes.
cp out/summary.json /tmp/boostx1214-summary-1.json
MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out "$NODE" main.ts
cmp -s /tmp/boostx1214-summary-1.json out/summary.json
check $? "second run is byte-identical"

# Bare run from cwd / with explicit dirs (server gate shape).
rm -rf /tmp/boostx1214-out && mkdir -p /tmp/boostx1214-out
(cd / && MAKEFUN_BOT_DIR="$OLDPWD" MAKEFUN_OUTPUT_DIR=/tmp/boostx1214-out "$NODE" "$OLDPWD/main.ts")
check $? "bare run from cwd / exits 0"
cmp -s POSTS.json /tmp/boostx1214-out/POSTS.json
check $? "bare run copies POSTS.json"

# POSTS.json shape: 4 unique srjdnn16 status addresses.
python3 - <<'PY'
import json, re, sys
posts = json.load(open("POSTS.json"))["posts"]
ok = len(posts) == 4 and len(set(posts)) == 4 and all(
    re.fullmatch(r"https://x\.com/srjdnn16/status/\d+", p) for p in posts
)
sys.exit(0 if ok else 1)
PY
check $? "POSTS.json holds 4 unique srjdnn16 addresses"

# README carries the three live badges and the referral footer.
grep -q 'make.fun/badge/boost-x-daily-20261214-2000.svg' README.md
check $? "README badge 1 (competition)"
grep -q 'rank.svg' README.md
check $? "README badge 2 (rank)"
grep -q 'reward.svg' README.md
check $? "README badge 3 (reward)"
grep -q 'ref=wffmhs5a' README.md
check $? "README referral footer"
grep -q 'SPDX-License-Identifier: MIT' LICENSE
check $? "LICENSE carries SPDX id"

echo "test_main: $pass passed, $fail failed"
[ "$fail" -eq 0 ]
