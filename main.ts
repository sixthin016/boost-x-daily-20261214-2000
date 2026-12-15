// Boost X 20261214 entry checker: validates the four named X posts and
// emits a deterministic summary. Second repair round: the kept quote
// plus three replies to high-engagement pool posts.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ACCOUNT = "srjdnn16";
const PLAY_CODE = "makefun-stadium-biscuit-onion";
const FALLBACK = [
  "https://x.com/srjdnn16/status/2132645846919549331",
  "https://x.com/srjdnn16/status/2132769246723571729",
  "https://x.com/srjdnn16/status/2132769851311575293",
  "https://x.com/srjdnn16/status/2132770469128392911",
];

type Entry = { posts: string[] };

function loadEntry(dir: string): Entry {
  const file = join(dir, "POSTS.json");
  if (!existsSync(file)) return { posts: [...FALLBACK] };
  const parsed = JSON.parse(readFileSync(file, "utf8")) as Entry;
  if (!Array.isArray(parsed.posts)) throw new Error("posts must be a list");
  return parsed;
}

function checkPosts(posts: string[]): string[] {
  if (posts.length < 1 || posts.length > 4) {
    throw new Error(`expected 1-4 posts, got ${posts.length}`);
  }
  const seen = new Set<string>();
  for (const url of posts) {
    const m = /^https:\/\/x\.com\/([^/]+)\/status\/(\d+)$/.exec(url);
    if (!m) throw new Error(`not an X post address: ${url}`);
    if (m[1] !== ACCOUNT) throw new Error(`post by ${m[1]}, not ${ACCOUNT}`);
    if (seen.has(m[2])) throw new Error(`duplicate post id ${m[2]}`);
    seen.add(m[2]);
  }
  return [...seen];
}

function main(): void {
  const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR;
  const entry = loadEntry(botDir);
  const ids = checkPosts(entry.posts);
  const summary = [
    `account ${ACCOUNT}`,
    `play_code ${PLAY_CODE}`,
    `posts ${entry.posts.length}`,
    ...ids.map((id, i) => `slot ${i + 1} ${id}`),
    "",
  ].join("\n");
  if (outDir) {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, "posts.json"),
      JSON.stringify({ posts: entry.posts }, null, 2) + "\n");
    writeFileSync(join(outDir, "summary.txt"), summary);
  }
  process.stdout.write(summary);
}

if (process.argv.includes("--help")) {
  process.stdout.write(
    "Usage: MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts\n");
} else {
  main();
}
