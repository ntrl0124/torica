import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { works } from "../../src/data/works.ts";

const html = readFileSync("dist/index.html", "utf8");
const shipped = readdirSync("dist", { recursive: true, encoding: "utf8" })
  .filter((path) => !path.startsWith("old_portfolio") && /\.(html|js|css)$/.test(path))
  .map((path) => readFileSync(`dist/${path}`, "utf8"))
  .join("\n");

test("公開する作品のリンクが、決めた順に並ぶ", () => {
  const positions = works
    .filter((work) => work.published)
    .map((work) => html.indexOf(`href="${work.href}"`));
  assert.ok(positions.every((position) => position >= 0));
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
});

test("許可待ちの作品とリンクが含まれない", () => {
  for (const work of works) {
    if (!work.published) {
      assert.ok(!shipped.includes(work.title), work.title);
      assert.ok(!shipped.includes(work.href), work.href);
      assert.ok(!shipped.includes(work.imageSrc), work.imageSrc);
    }
    if (work.extraLink && !work.extraLink.published) {
      assert.ok(!shipped.includes(work.extraLink.href), work.extraLink.href);
    }
  }
});

test("公開する作品の画像と動画がそろっている", () => {
  for (const work of works.filter((item) => item.published)) {
    for (const src of [work.imageSrc, work.movie?.src, work.capture?.src]) {
      if (src?.startsWith("/")) assert.ok(existsSync(`dist${src}`), src);
    }
  }
});

test("公開ページのSNSアイコンが決めた順に並ぶ", () => {
  const sns = html.match(/<ul\b[^>]*aria-label="SNS"[^>]*>([\s\S]*?)<\/ul>/)?.[1];
  assert.ok(sns, "SNSの一覧が見つかりません");
  const labels = [...sns.matchAll(/<a\b[^>]*aria-label="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(labels, [
    "booth",
    "note",
    "YouTube",
    "twitch",
    "X",
    "mixi2",
    "GitHub",
  ]);
});

test("サイト名とお問い合わせ・応援ボタンがある", () => {
  assert.match(html, /<h1\b[^>]*>TORICA<\/h1>/);
  for (const text of ["お問い合わせ", "ひとくち応援", "OFUSE"]) {
    assert.ok(html.includes(text), text);
  }
  assert.ok(!html.includes("ひとくち応援する"));
});

test("残すと決めたファイルがある", () => {
  assert.ok(existsSync("dist/old_portfolio/index.html"));
  assert.ok(existsSync("dist/app-ads.txt"));
});
