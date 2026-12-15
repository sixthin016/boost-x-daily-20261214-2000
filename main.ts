// Boost X 20261214 entry program.
// Reads POSTS.json beside this file (or under MAKEFUN_BOT_DIR),
// validates the list of X post addresses, and copies it into the
// output directory (MAKEFUN_OUTPUT_DIR, default /output) as
// POSTS.json plus a small deterministic summary. No network, no
// clock: the same input always writes the same bytes.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const sourcePath = join(botDir, "POSTS.json");

interface PostsFile {
  posts: string[];
}

function fail(message: string): never {
  console.error(`boost-x-20261214: ${message}`);
  process.exit(1);
}

let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(sourcePath, "utf8"));
} catch (err) {
  fail(`cannot read ${sourcePath}: ${(err as Error).message}`);
}

const posts = (parsed as PostsFile)?.posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  fail("POSTS.json must name between 1 and 4 posts");
}

const addressPattern =
  /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;
const seen = new Set<string>();
let handle: string | null = null;
for (const address of posts) {
  const match = addressPattern.exec(address);
  if (!match) fail(`not an X post address: ${address}`);
  if (seen.has(match[3])) fail(`duplicate post id: ${match[3]}`);
  seen.add(match[3]);
  if (handle === null) handle = match[2];
  if (match[2].toLowerCase() !== handle.toLowerCase()) {
    fail("every post must come from the same X account");
  }
}

mkdirSync(outDir, { recursive: true });
copyFileSync(sourcePath, join(outDir, "POSTS.json"));

const postIds = posts.map((address) => address.split("/").pop() as string);
const chronological = [...postIds].sort((a, b) =>
  a.length !== b.length ? a.length - b.length : a < b ? -1 : 1,
);
const summary = {
  competition: "boost-x-daily-20261214-2000",
  account: handle,
  post_count: posts.length,
  post_ids: postIds,
  listed_chronologically:
    JSON.stringify(postIds) === JSON.stringify(chronological),
};
writeFileSync(
  join(outDir, "summary.json"),
  JSON.stringify(summary, null, 2) + "\n",
);
