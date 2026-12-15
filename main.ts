// Boost X 20261214 fix3: validate the four entry post addresses and
// emit a deterministic summary for the grader dossier.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

if (process.argv.includes("--help")) {
  console.log("Usage: MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts");
  console.log("Validates POSTS.json (1-4 @srjdnn16 post addresses) and");
  console.log("writes summary.json + summary.txt into the output directory.");
  process.exit(0);
}

type Entry = { posts: string[] };

function loadEntry(): Entry {
  const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
  const parsed = JSON.parse(raw) as Entry;
  if (!Array.isArray(parsed.posts)) throw new Error("posts must be a list");
  return parsed;
}

function checkPosts(posts: string[]): string[] {
  if (posts.length < 1 || posts.length > 4) {
    throw new Error(`expected 1-4 posts, got ${posts.length}`);
  }
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const url of posts) {
    const m = url.match(/^https:\/\/x\.com\/srjdnn16\/status\/(\d+)$/);
    if (!m) throw new Error(`bad post address: ${url}`);
    if (seen.has(m[1])) throw new Error(`duplicate post: ${m[1]}`);
    seen.add(m[1]);
    ids.push(m[1]);
  }
  return ids;
}

const entry = loadEntry();
const ids = checkPosts(entry.posts);
mkdirSync(outDir, { recursive: true });
const summary = {
  competition: "boost-x-daily-20261214-2000",
  account: "srjdnn16",
  play_code: "makefun-stadium-biscuit-onion",
  post_count: ids.length,
  post_ids: ids,
  posts: entry.posts,
};
writeFileSync(join(outDir, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
writeFileSync(
  join(outDir, "summary.txt"),
  `boost-x-daily-20261214-2000 fix3: ${ids.length} posts from @srjdnn16\n` +
    entry.posts.map((p, i) => `${i + 1}. ${p}`).join("\n") +
    "\n",
);
console.log(`OK ${ids.length} posts validated`);
