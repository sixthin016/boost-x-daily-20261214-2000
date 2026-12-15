#!/usr/bin/env bash
# Local gates for the fix2 entry: bare run, output run, determinism,
# validation failures, dossier size.
set -u
cd "$(dirname "$0")"
NODE="${NODE:-node}"
pass=0; fail=0
ok() { if [ "$1" -eq 0 ]; then pass=$((pass+1)); echo "ok - $2";
       else fail=$((fail+1)); echo "FAIL - $2"; fi; }

out=$(cd / && "$NODE" "$OLDPWD/main.ts" 2>/dev/null); rc=$?
[ $rc -eq 0 ] && echo "$out" | grep -q "posts 4"; ok $? "bare run cwd /"

tmp=$(mktemp -d)
MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR="$tmp/out" "$NODE" main.ts >/dev/null
[ -s "$tmp/out/posts.json" ] && [ -s "$tmp/out/summary.txt" ]
ok $? "output files written"

MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR="$tmp/out2" "$NODE" main.ts >/dev/null
cmp -s "$tmp/out/posts.json" "$tmp/out2/posts.json" &&
  cmp -s "$tmp/out/summary.txt" "$tmp/out2/summary.txt"
ok $? "deterministic output"

python3 - <<'PY'
import json
posts = json.load(open("POSTS.json"))["posts"]
assert posts == [
 "https://x.com/srjdnn16/status/2132645846919549331",
 "https://x.com/srjdnn16/status/2132769246723571729",
 "https://x.com/srjdnn16/status/2132769851311575293",
 "https://x.com/srjdnn16/status/2132770469128392911"], posts
PY
ok $? "POSTS.json exact four"

mkdir -p "$tmp/dup"
printf '{"posts":["https://x.com/srjdnn16/status/1","https://x.com/srjdnn16/status/1"]}' \
  > "$tmp/dup/POSTS.json"
MAKEFUN_BOT_DIR="$tmp/dup" "$NODE" main.ts >/dev/null 2>&1
[ $? -ne 0 ]; ok $? "duplicates rejected"

mkdir -p "$tmp/other"
printf '{"posts":["https://x.com/someone/status/1"]}' > "$tmp/other/POSTS.json"
MAKEFUN_BOT_DIR="$tmp/other" "$NODE" main.ts >/dev/null 2>&1
[ $? -ne 0 ]; ok $? "wrong account rejected"

mkdir -p "$tmp/five"
python3 -c "import json;json.dump({'posts':[f'https://x.com/srjdnn16/status/{i}' for i in range(5)]},open('$tmp/five/POSTS.json','w'))"
MAKEFUN_BOT_DIR="$tmp/five" "$NODE" main.ts >/dev/null 2>&1
[ $? -ne 0 ]; ok $? "five posts rejected"

[ "$(grep -c 'make.fun/badge/boost-x-daily-20261214-2000' README.md)" -eq 3 ] &&
  grep -q 'make.fun/bounty/boost-x-daily-20261214-2000' README.md &&
  grep -q 'ref=wffmhs5a' README.md
ok $? "README badges + footer"

grep -q 'SPDX-License-Identifier: MIT' LICENSE; ok $? "LICENSE SPDX"

size=$(cat main.ts POSTS.json README.md LICENSE package.json test_main.sh | wc -c)
echo "dossier bytes: $size (cap 1572864)"
[ "$size" -le 1572864 ]; ok $? "dossier <= 1536 KiB"

rm -rf "$tmp"
echo "pass $pass fail $fail"
[ "$fail" -eq 0 ]
