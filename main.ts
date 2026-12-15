// Boost X 20261214 (fix entry): validate the four named quote posts and
// emit a deterministic summary. The posts themselves live on X; this
// program only proves the entry list is well formed: 1-4 addresses,
// one account, no duplicates, numeric status ids.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ACCOUNT = "srjdnn16";
const POST_RE = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/;

function botDir(): string {
  return process.env.MAKEFUN_BOT_DIR ?? dirname(fileURLToPath(import.meta.url));
}

function loadPosts(): string[] {
  const raw = readFileSync(join(botDir(), "POSTS.json"), "utf8");
  const data: unknown = JSON.parse(raw);
  if (typeof data !== "object" || data === null || !("posts" in data)) {
    throw new Error("POSTS.json must be an object with a posts array");
  }
  const posts = (data as { posts: unknown }).posts;
  if (!Array.isArray(posts) || posts.some((p) => typeof p !== "string")) {
    throw new Error("posts must be an array of strings");
  }
  return posts as string[];
}

function validate(posts: string[]): string[] {
  if (posts.length < 1 || posts.length > 4) {
    throw new Error(`expected 1-4 posts, found ${posts.length}`);
  }
  const ids: string[] = [];
  for (const post of posts) {
    const m = POST_RE.exec(post);
    if (!m) throw new Error(`not an X status address: ${post}`);
    if (m[1] !== ACCOUNT) throw new Error(`wrong account in ${post}`);
    if (ids.includes(m[2])) throw new Error(`duplicate post id ${m[2]}`);
    ids.push(m[2]);
  }
  return ids;
}

function main(): void {
  if (process.argv.includes("--help")) {
    process.stdout.write(
      "usage: MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts\n" +
      "Validates POSTS.json (1-4 quote posts, one account) and writes\n" +
      "posts.json + summary.txt to MAKEFUN_OUTPUT_DIR when set.\n");
    return;
  }
  const posts = loadPosts();
  const ids = validate(posts);
  const summary = [
    `account ${ACCOUNT}`,
    `posts ${posts.length}`,
    ...posts.map((p, i) => `slot ${i + 1} ${ids[i]} ${p}`),
  ].join("\n") + "\n";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (outDir) {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, "posts.json"),
      JSON.stringify({ account: ACCOUNT, posts }, null, 2) + "\n");
    writeFileSync(join(outDir, "summary.txt"), summary);
  }
  process.stdout.write(summary);
}

main();
